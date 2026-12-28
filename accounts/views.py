import json
from django.shortcuts import render, redirect
from django.contrib.auth import login, authenticate, logout
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from .forms import LoginForm, SignupForm

def login_view(request):
    if request.method == 'POST':
        form = LoginForm(request, data=request.POST)
        if form.is_valid():
            username = form.cleaned_data.get('username')
            password = form.cleaned_data.get('password')
            user = authenticate(request, username=username, password=password)
            if user is not None:
                login(request, user)
                return redirect('/')  
    else:
        form = LoginForm()
    return render(request, 'accounts/login.html', {'form': form})

def signup_view(request):
    if request.method == 'POST':
        form = SignupForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.set_password(form.cleaned_data['password'])
            user.save()
            login(request, user)
            return redirect('/')  
    else:
        form = SignupForm()
    return render(request, 'accounts/signup.html', {'form': form})

def logout_view(request):
    logout(request)
    return redirect('/')  



def delete_account(request):
    if request.method == "POST":
        if request.user.is_authenticated:
            user = request.user
            logout(request)
            user.delete()

            return JsonResponse({"status": "success"})

    return JsonResponse({"status": "failed"}, status=400)


# --- JSON API views for React frontend ---

def _serialize_user(user):
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
    }


@ensure_csrf_cookie
def api_csrf(request):
    return JsonResponse({"csrfToken": get_token(request)})


def api_me(request):
    if request.user.is_authenticated:
        return JsonResponse({
            "authenticated": True,
            "user": _serialize_user(request.user),
        })
    return JsonResponse({"authenticated": False, "user": None})


def api_login(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if not username or not password:
        return JsonResponse({"error": "Username and password are required."}, status=400)

    user = authenticate(request, username=username, password=password)
    if user is None:
        return JsonResponse({"error": "Invalid username or password."}, status=401)

    login(request, user)
    return JsonResponse({"status": "success", "user": _serialize_user(user)})


def api_signup(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    form = SignupForm(data)
    if not form.is_valid():
        return JsonResponse({"error": "Validation failed", "errors": form.errors}, status=400)

    user = form.save(commit=False)
    user.set_password(form.cleaned_data["password"])
    user.save()
    login(request, user)
    return JsonResponse({"status": "success", "user": _serialize_user(user)}, status=201)


def api_logout(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    logout(request)
    return JsonResponse({"status": "success"})


def api_delete_account(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    user = request.user
    logout(request)
    user.delete()
    return JsonResponse({"status": "success"})