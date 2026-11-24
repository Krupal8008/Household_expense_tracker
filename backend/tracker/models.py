import secrets
from decimal import Decimal
 
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

def generate_invite_code():
    #auto generate house 8bytes code
    return secrets.token_urlsafe(8)

class Household(models.Model):
    house_name=models.CharField(max_length=80)
    invite_code=models.CharField(max_length=12, unique=True, default=generate_invite_code)
    created_at= models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.house_name

class Category(models.Model):
    name=models.CharField(max_length=80)
    household=models.ForeignKey(Household, on_delete=models.CASCADE)

    class Meta:
        constraints =[
            models.UniqueConstraint(
                fields=["household","name"],name="unique_category_per_household"
            ),
        ]
    def __str__(self):
        return self.name

class Budget(models.Model):
    #no category then no need for its budget to exist
    category=models.ForeignKey(Category, on_delete=models.CASCADE)
    #store atcual vlaue it doent get rounded 
    amount=models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    month=models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    year = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(2000), MaxValueValidator(2100)]
    )

    class Meta:
        constraints =[
            models.UniqueConstraint(
                fields=["category","month","year"],name="unique_budget_per_month"
            )
        ]
    def __str__(self):
        return f"{self.category} {self.month}/{self.year}: {self.amount}"

class Expense(models.Model):
    # title, amount, date, note, created_by
    title=models.CharField(max_length=100)
    amount=models.DecimalField(max_digits=10, decimal_places=2,validators=[MinValueValidator(Decimal("0.01"))])
    date=models.DateField(default=timezone.localdate)
    description=models.TextField(blank=True)

    created_by=models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True
    )#for keeping user of expense records if user gets delete

    household = models.ForeignKey(Household, on_delete=models.CASCADE)
    # PROTECT stops a category from being deleted while expenses still use it
    category=models.ForeignKey(Category, on_delete=models.PROTECT)
    def __str__(self):
        return f"{self.title} ({self.amount})"


#user data is already stored in the user model profile connects user model to household model 
#additional info related to user that cant be stored in the user table
class Profile(models.Model):
    #bootleg ENUM since django doesnt have built in enum
    class Role(models.TextChoices):
        OWNER= "owner","Owner"
        MEMBER = "member" , "Member"
    user = models.OneToOneField( settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    household = models.ForeignKey(Household, on_delete=models.SET_NULL, null=True, blank=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.MEMBER)
    def __str__(self):
        return f"{self.user} ({self.role})"