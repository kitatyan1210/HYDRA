"""
URL configuration for hydra_backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path

urlpatterns = [
    path('admin/', admin.site.urls),
]

from django.conf import settings
from django.views.static import serve
from django.views.decorators.clickjacking import xframe_options_sameorigin
import os
from game.loop import api
root = settings.BASE_DIR.parent
# Explicit opt-in for a side-by-side local build. Keep the normal launcher intact.
review = os.environ.get('HYDRA_REVIEW') == '1'
staging = root / '.local' / 'quality07' / 'release'
web = staging / 'Web' if review else root / 'UnityHydra' / 'Web'
client = staging / 'dist' if review else root / 'dist'
urlpatterns += [
    path('api/play/<str:action>', api),
    path('unity/<path:path>', xframe_options_sameorigin(serve), {'document_root':web}),
    path('assets/<path:path>', serve, {'document_root':client/'assets'}),
    path('assembly/<path:path>', serve, {'document_root':root/'public'/'assembly'}),
    path('', serve, {'document_root':client,'path':'index.html'}),
]
