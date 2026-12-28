from django.urls import path
from . import views

urlpatterns = [
    path('csrf/', views.api_csrf, name='api_csrf'),
    path('me/', views.api_me, name='api_me'),
    path('login/', views.api_login, name='api_login'),
    path('signup/', views.api_signup, name='api_signup'),
    path('logout/', views.api_logout, name='api_logout'),
    path('delete-account/', views.api_delete_account, name='api_delete_account'),
]
