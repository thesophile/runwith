from django.urls import path
from . import api_views

urlpatterns = [
    path('init/', api_views.api_init, name='api_manim_init'),
    path('execute/', api_views.api_execute, name='api_manim_execute'),
    path('task-status/<str:task_id>/', api_views.api_task_status, name='api_manim_task_status'),
    path('codes/', api_views.api_list_codes, name='api_manim_codes'),
    path('codes/create/', api_views.api_create_code, name='api_manim_create_code'),
    path('codes/save/', api_views.api_save_current_code, name='api_manim_save_code'),
    path('codes/<int:code_id>/', api_views.api_get_code, name='api_manim_get_code'),
    path('codes/<int:code_id>/rename/', api_views.api_rename_code, name='api_manim_rename_code'),
    path('codes/<int:code_id>/delete/', api_views.api_delete_code, name='api_manim_delete_code'),
    path('session/code/', api_views.api_update_session_code, name='api_manim_session_code'),
    path('share/', api_views.api_get_share_url, name='api_manim_share'),
    path('share/visibility/', api_views.api_set_visibility, name='api_manim_visibility'),
]
