from django.db import models

# Create your models here.
import uuid
from django.conf import settings

class Bay(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL,on_delete=models.CASCADE)
    kit = models.PositiveSmallIntegerField(default=0)
    damage = models.PositiveSmallIntegerField(default=0)
    coins = models.PositiveBigIntegerField(default=2500)
    wins = models.PositiveIntegerField(default=0)
    active = models.ForeignKey('Flight',null=True,on_delete=models.SET_NULL,related_name='+')

class Flight(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid4)
    bay = models.ForeignKey(Bay,on_delete=models.CASCADE)
    kit = models.PositiveSmallIntegerField()
    win = models.BooleanField(null=True)
    damage = models.PositiveSmallIntegerField(default=0)
    reward = models.PositiveIntegerField(default=0)
    created = models.DateTimeField(auto_now_add=True)
