import json
from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods
from .models import Bay, Flight

def error(message, status=400, *, field=None):
    return JsonResponse({'error': message, **({'field': field} if field else {})}, status=status)


def password_message(exception):
    # Report the validator that actually rejected the password. Keep Django's
    # validation policy and never include submitted credentials in responses.
    issues = {issue.code: issue for issue in exception.error_list}
    if 'password_too_short' in issues:
        minimum = issues['password_too_short'].params['min_length']
        return f'パスワードは{minimum}文字以上にしてください。'
    if 'password_entirely_numeric' in issues:
        return '数字だけのパスワードは使えません。英字などを加えてください。'
    if 'password_too_similar' in issues:
        return 'パイロット名に似すぎています。別の言葉でパスワードを作ってください。'
    if 'password_too_common' in issues:
        return 'よく使われるパスワードです。推測されにくい組み合わせにしてください。'
    return 'このパスワードは使えません。別のパスワードを入力してください。'


def sign_in(request, data, *, register):
    User = get_user_model()
    name, password = data.get('name'), data.get('password')
    if not isinstance(name, str) or not name.strip():
        return error('パイロット名を入力してください。', field='name')
    # create_user normalizes usernames too. Apply the same conversion to
    # login and length checks, including full-width alphanumerics from IMEs.
    name = User.normalize_username(name.strip())
    if not 1 <= len(name) <= 12:
        return error('パイロット名は1〜12文字で入力してください。', field='name')
    if not isinstance(password, str) or not password.strip():
        return error('パスワードを入力してください。', field='password')
    if len(password) > 128:
        return error('パスワードは128文字以内で入力してください。', field='password')

    if register:
        user = User(username=name)
        try:
            user.username_validator(name)
        except ValidationError:
            return error('名前に空白や絵文字は使えません。日本語・英数字・記号（@ . + - _）を使ってください。', field='name')
        try:
            validate_password(password, user)
        except ValidationError as exc:
            return error(password_message(exc), field='password')
        try:
            with transaction.atomic():
                user = User.objects.create_user(username=name, password=password)
                Bay.objects.create(user=user)
        except IntegrityError:
            if User.objects.filter(username=name).exists():
                return error('この名前は登録済みです。ログインするか、別の名前を選んでください。', field='name')
            raise
    else:
        user = authenticate(request, username=name, password=password)
        if not user:
            return error('名前またはパスワードが違います。', 401)
    login(request, user)

@ensure_csrf_cookie
@require_http_methods(['GET','POST'])
def api(request, action):
    if (request.method == 'GET') != (action == 'state'):
        return error('操作が無効です',405)
    try:
        data = json.loads(request.body or b'{}')
    except ValueError:
        return error('入力を確認してください')
    if not isinstance(data,dict):
        return error('形式が無効です')
    if action == 'logout':
        logout(request)
        return JsonResponse({})
    if action in ('login','register'):
        failure = sign_in(request, data, register=action=='register')
        if failure is not None:
            return failure
    if not request.user.is_authenticated:
        if action == 'state':
            return JsonResponse({}, headers={'X-Hydra-Play': 'Bay07'})
        return error('再ログインしてください',401)
    with transaction.atomic():
        bay,_ = Bay.objects.select_for_update().get_or_create(user=request.user)
        if bay.active_id and action in ('equip','launch','repair'):
            return error('出撃中です。再読み込みして格納庫へ戻ってください',409)
        if action in ('equip','launch'):
            kit=data.get('kit')
            if type(kit)!=int or not 0<=kit<128:
                return error('装備が無効です')
            if bay.damage:
                return error('先に修理してください')
            bay.kit=kit
            if action=='launch':
                bay.active=Flight.objects.create(bay=bay,kit=kit)
        elif action in ('finish','abort'):
            f=bay.active
            if not f or str(f.pk)!=data.get('id'):
                return error('別の出撃が開始されています。再読み込みしてください',409)
            if action=='abort':
                bay.active=None
            elif f.win is None:
                win,damage=data.get('win'),data.get('damage')
                if type(win)!=bool or type(damage)!=int or not 0<=damage<128:
                    return error('結果が無効です')
                f.win=win
                f.reward=(500 if bay.wins else 800) if win else 100
                f.damage=bay.damage=damage
                bay.wins+=int(win)
                bay.coins+=f.reward
                f.save()
        elif action=='repair':
            bay.damage=0
        elif action not in ('state','login','register'):
            return error('操作が無効です')
        if action!='state':
            bay.save()
        f=bay.active
        return JsonResponse(dict(name=request.user.username,kit=bay.kit,coins=bay.coins,
            wins=bay.wins,damage=bay.damage,flight=f and dict(id=str(f.pk),kit=f.kit,
            win=f.win,reward=f.reward)))
