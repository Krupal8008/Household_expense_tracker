from decimal import Decimal 
from django.db import transaction
from django.db.models import ProtectedError, Sum
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Budget, Category, Expense, Profile
from .serializers import (
    BudgetSerializer,
    CategorySerializer,
    ExpenseSerializer,
    HouseholdSerializer,
    JoinHouseholdSerializer,
    MeSerializer,
    RegisterSerializer,
)

#helper functions for repetetive tasks
def require_household(user):
    #check for users household and if they dont have it raises a 403 error
    profile = Profile.objects.filter(user=user).select_related("household").first()
    if profile is None or profile.household is None:
        raise PermissionDenied("Create or join a household first.")
    return profile.household

def int_param(params, name):
    # Read ?name=5 from the URL as a number; None if missing; 400 if not a number.
    value = params.get(name)
    if value in (None, ""):
        return None
    try:
        return int(value)
    except ValueError:
        raise ValidationError({name: "Must be a number."})

def money(value):
    # format decimal value as '450.00' so every amount in api look same
    return f"{value:.2f}"



#registering a users, households and joining households 
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

class HouseholdCreateView(generics.CreateAPIView):
    serializer_class = HouseholdSerializer
    permission_classes = [IsAuthenticated] #can only create house if they are registered 
 
    def perform_create(self, serializer):
        # get_or_create is used for user with no profile to get their profile created e.g. superuser
        profile, _ = Profile.objects.get_or_create(user=self.request.user)
        if profile.household_id is not None:
            raise ValidationError("You already belong to a household.")
        # atomic: both steps succeed together, or neither happens (no orphan household)
        # serializer.save and profile update are done together so there are no chance that a household gets created wihtout a user registered to it 
        with transaction.atomic():
            household = serializer.save()
            profile.household = household
            profile.role = Profile.Role.OWNER  #person making the house becomes the owner
            profile.save(update_fields=["household", "role"])

class JoinHouseholdView(generics.GenericAPIView):
    serializer_class = JoinHouseholdSerializer
    permission_classes = [IsAuthenticated]
 
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile, _ = Profile.objects.get_or_create(user=request.user)
        if profile.household_id is not None:
            raise ValidationError("You already belong to a household.")
        household = serializer.validated_data["invite_code"]  # a Household object
        profile.household = household
        profile.role = Profile.Role.MEMBER
        profile.save(update_fields=["household", "role"])
        return Response(HouseholdSerializer(household).data, status=status.HTTP_200_OK)


class MeView(generics.RetrieveAPIView):
    #tells frontend which user it is and which house they belong to 
    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]
 
    def get_object(self):
        return self.request.user



#category,budget,expenses
#isolation of data comes from get_queryset. every query starts from the users own
#household, so another houses records simply don't exist (404) for this user.

class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]
 
    def get_queryset(self):
        household = require_household(self.request.user)
        return Category.objects.filter(household=household).order_by("name")
 
    def perform_create(self, serializer):
        # the household is attached here, so the client can never choose it
        serializer.save(household=require_household(self.request.user))
 
    def destroy(self, request, *args, **kwargs):
        # Expense.category is PROTECT, so deleting a used category raises ProtectedError
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This category has expenses, so it can't be deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated]
 
    def get_queryset(self):
        household = require_household(self.request.user)
        queryset = Budget.objects.filter(category__household=household).select_related("category")
        #supports /api/budgets/?month=11&year=2026
        #query_params are parameters by users as the above url
        month = int_param(self.request.query_params, "month")
        year = int_param(self.request.query_params, "year")
        if month:
            queryset = queryset.filter(month=month)
        if year:
            queryset = queryset.filter(year=year)
        return queryset.order_by("category__name")
    # no perform_create needed, budget reaches household through category

#i want it so owner can select created_by for other user like a drop down list or something 
class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated,IsSameHousehold]
    def get_queryset(self):
        profile = Profile.objects.filter(
            user=self.request.user
        ).first()
        if profile is None or profile.household_id is None:
            return Expense.objects.none()
        return Expense.objects.filter(
            household_id=profile.household_id,
            category__household_id=profile.household_id
        )
    def perform_create(self, serializer):
        profile = Profile.objects.filter(
            user=self.request.user
        ).first()
        if profile is None or profile.household_id is None:
            raise PermissionDenied(
                "Create or join a household first."
            )
        serializer.save(
            household=profile.household,
            created_by=self.request.user
        )

