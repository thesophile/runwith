import json
import os
import uuid

from django.conf import settings
from django.core.cache import cache
from django.http import JsonResponse
from django_q.models import OrmQ, Task
from django_q.tasks import async_task

from .cache_utils import (
    get_current_code_id,
    get_current_code_name,
    get_previous_code,
    save_to_cache,
    set_current_code_id,
    set_current_code_name,
)
from .models import Code
from .utils import delete_old_files, find_class_name
from .views import (
    MAX_QUEUE,
    cluster_is_running,
    flush_stale_queue,
    get_code_hash,
    get_queue_size,
)


def _serialize_code(code):
    return {
        "id": code.id,
        "name": code.name,
        "share_id": code.share_id,
        "is_public": code.is_public,
    }


def _detect_output_type(code):
    if "self.play" in code or "self.wait" in code:
        return "video"
    if "self.add" in code:
        return "image"
    return "none"


def api_init(request):
    share_id = request.GET.get("id")
    saved_codes = []
    if request.user.is_authenticated:
        saved_codes = [
            _serialize_code(c)
            for c in Code.objects.filter(user=request.user).order_by("id")
        ]

    previous_code = get_previous_code(request)
    current_code_id = get_current_code_id(request)
    current_code_name = get_current_code_name(request)
    alert_message = None

    if share_id:
        try:
            shared_code = Code.objects.get(share_id=share_id)
            if not shared_code.is_public and (
                not request.user.is_authenticated or shared_code.user != request.user
            ):
                alert_message = "This project is private."
            else:
                previous_code = shared_code.code_text
                current_code_name = shared_code.name
                save_to_cache(request, previous_code)
                if request.user.is_authenticated and shared_code.user == request.user:
                    current_code_id = shared_code.id
                    set_current_code_id(request, shared_code.id)
                    set_current_code_name(request, shared_code.name)
        except Code.DoesNotExist:
            alert_message = "Project not found."

    return JsonResponse({
        "previous_code": previous_code,
        "current_code_id": current_code_id,
        "current_code_name": current_code_name,
        "saved_codes": saved_codes,
        "media_url": settings.MEDIA_URL,
        "alert_message": alert_message,
    })


def api_execute(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    code = data.get("code", "")
    save_to_cache(request, code)

    if not cluster_is_running():
        return JsonResponse({
            "error": "Error: The processing service is currently unavailable. Please try again later.",
            "cluster_error": True,
        }, status=503)

    media_dir = os.path.join(settings.BASE_DIR, "media")
    delete_old_files(media_dir)

    code_hash = get_code_hash(code)
    class_name = find_class_name(code)
    random_id = uuid.uuid4().hex[:8]
    media_name = f"{class_name}_{random_id}"

    existing = cache.get(code_hash)
    if existing:
        return JsonResponse({"task_id": existing, "status": "already_running"})

    flush_stale_queue()

    if get_queue_size() >= MAX_QUEUE:
        return JsonResponse({
            "error": "Server busy. Too many jobs. Try again in a minute.",
            "queue_full": True,
        }, status=429)

    task_id = async_task("manim.views.run_docker_command", media_name, code)
    output_type = _detect_output_type(code)

    return JsonResponse({
        "task_id": task_id,
        "media_name": media_name,
        "media_url": settings.MEDIA_URL,
        "output_type": output_type,
    })


def api_task_status(request, task_id):
    task_id = str(task_id)
    if Task.objects.filter(id=task_id).exists():
        task = Task.objects.get(id=task_id)
        if task.success:
            return JsonResponse({"status": "done"})

        try:
            raw = str(task.result or "")
        except Exception as e:
            return JsonResponse({"status": "failed", "error": f"could not read result: {e}"})

        lines = raw.strip().splitlines()
        error_line = next(
            (line.strip() for line in reversed(lines) if line.strip()),
            "Unknown error",
        )
        return JsonResponse({"status": "failed", "error": error_line})

    if OrmQ.objects.filter(payload__contains=task_id).exists():
        return JsonResponse({"status": "queued"})

    return JsonResponse({"status": "processing"})


def api_list_codes(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    codes = [
        _serialize_code(c)
        for c in Code.objects.filter(user=request.user).order_by("id")
    ]
    return JsonResponse({"codes": codes})


def api_get_code(request, code_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    try:
        code = Code.objects.get(id=code_id, user=request.user)
    except Code.DoesNotExist:
        return JsonResponse({"error": "Project not found."}, status=404)

    set_current_code_id(request, code.id)
    set_current_code_name(request, code.name)
    save_to_cache(request, code.code_text)

    return JsonResponse({
        **_serialize_code(code),
        "code_text": code.code_text,
    })


def api_create_code(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = (data.get("name") or "").strip()
    code_text = data.get("code_text", "")
    is_public = bool(data.get("is_public", True))

    if not name:
        return JsonResponse({"error": "Project name is required."}, status=400)

    code = Code.objects.create(
        user=request.user,
        name=name,
        code_text=code_text,
        is_public=is_public,
    )
    set_current_code_id(request, code.id)
    set_current_code_name(request, code.name)
    save_to_cache(request, code_text)

    return JsonResponse({
        "status": "success",
        "code": {**_serialize_code(code), "code_text": code.code_text},
    }, status=201)


def api_save_current_code(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    new_code_text = data.get("code_text")
    if not new_code_text:
        return JsonResponse({"error": "Code text cannot be empty."}, status=400)

    current_code_id = data.get("code_id") or get_current_code_id(request)
    if not current_code_id:
        return JsonResponse({"error": "Create a new project first."}, status=400)

    updated = Code.objects.filter(user=request.user, id=current_code_id).update(
        code_text=new_code_text
    )
    if not updated:
        return JsonResponse({"error": "Project not found."}, status=404)

    save_to_cache(request, new_code_text)
    return JsonResponse({"status": "success"})


def api_rename_code(request, code_id):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    new_name = (data.get("name") or "").strip()
    if not new_name:
        return JsonResponse({"error": "Name cannot be empty."}, status=400)

    try:
        code = Code.objects.get(id=code_id, user=request.user)
    except Code.DoesNotExist:
        return JsonResponse({"error": "Project not found."}, status=404)

    code.name = new_name
    code.save()

    if get_current_code_id(request) == code.id:
        set_current_code_name(request, new_name)

    return JsonResponse({"status": "success", "code": _serialize_code(code)})


def api_delete_code(request, code_id):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    try:
        code = Code.objects.get(id=code_id, user=request.user)
    except Code.DoesNotExist:
        return JsonResponse({"error": "Project not found."}, status=404)

    if get_current_code_id(request) == code.id:
        set_current_code_id(request, None)
        set_current_code_name(request, None)

    code.delete()
    return JsonResponse({"status": "success"})


def api_update_session_code(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    save_to_cache(request, data.get("code_text", ""))
    return JsonResponse({"status": "success"})


def api_get_share_url(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Please log in to share projects."}, status=401)

    code_id = request.GET.get("code_id") or get_current_code_id(request)
    if not code_id:
        return JsonResponse({"no_code_id": "Please create or open a project first."})

    try:
        code = Code.objects.get(id=code_id, user=request.user)
    except Code.DoesNotExist:
        return JsonResponse({"error": "Project not found."}, status=404)

    base_url = request.build_absolute_uri("/manim")
    share_url = f"{base_url}?id={code.share_id}"
    return JsonResponse({
        "is_public": code.is_public,
        "url": share_url,
    })


def api_set_visibility(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    code_id = data.get("code_id") or get_current_code_id(request)
    if not code_id:
        return JsonResponse({"error": "No active project."}, status=400)

    try:
        code = Code.objects.get(id=code_id, user=request.user)
    except Code.DoesNotExist:
        return JsonResponse({"error": "Project not found."}, status=404)

    code.is_public = bool(data.get("is_public", False))
    code.save()
    return JsonResponse({"status": "success", "is_public": code.is_public})
