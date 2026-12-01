from decimal import Decimal 
from django.db import transaction
from django.db.models import ProtectedError, Sum
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Budget, Category, Expense, Profile,generate_invite_code
from .serializers import (
    BudgetSerializer,
    CategorySerializer,
    ExpenseSerializer,
    HouseholdSerializer,
    JoinHouseholdSerializer,
    MeSerializer,
    RegisterSerializer,
    HouseholdMemberSerializer,
)
from .Permissions import OwnerCanChange, OwnExpenseOrOwner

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
    
class RegenerateInviteCodeView(APIView):
    # POST /api/household/invite-code/ -> owner replaces the code; the old one stops working
    permission_classes = [IsAuthenticated, OwnerCanChange]
 
    def post(self, request):
        household = require_household(request.user)
        household.invite_code = generate_invite_code()
        household.save(update_fields=["invite_code"])
        return Response(HouseholdSerializer(household).data)
 

class MeView(generics.RetrieveAPIView):
    #tells frontend which user it is and which house they belong to 
    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]
 
    def get_object(self):
        return self.request.user


class HouseholdMembersView(generics.ListAPIView):
    serializer_class = HouseholdMemberSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        household = require_household(self.request.user)
        return (
            Profile.objects
            .filter(household=household)
            .select_related("user")
            .order_by("role", "user__username")
        )




#category,budget,expenses
#isolation of data comes from get_queryset. every query starts from the users own
#household, so another houses records simply don't exist (404) for this user.

class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [
        IsAuthenticated,
        OwnerCanChange
    ]
 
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
    permission_classes = [
        IsAuthenticated,
        OwnerCanChange
    ]
 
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
    permission_classes = [
        IsAuthenticated,
        OwnExpenseOrOwner
    ]
 
    def get_queryset(self):
        household = require_household(self.request.user)
        queryset = Expense.objects.filter(household=household).select_related("category", "created_by")
        # supports /api/expenses/?month=11&year=2026&category=3
        params = self.request.query_params
        month = int_param(params, "month")
        year = int_param(params, "year")
        category = int_param(params, "category")
        if month:
            queryset = queryset.filter(date__month=month)
        if year:
            queryset = queryset.filter(date__year=year)
        if category:
            queryset = queryset.filter(category_id=category)
        return queryset.order_by("-date", "-id")
 
    def perform_create(self, serializer):
        serializer.save(
            household=require_household(self.request.user),
            created_by=self.request.user,
        )


#dashboard
class SummaryView(APIView):
    # GET /api/summary/?month=11&year=2026 -> budget, spent, remaining per category.
 
    permission_classes = [IsAuthenticated]
 
    def get(self, request):
        household = require_household(request.user)
        today = timezone.localdate()
        month = int_param(request.query_params, "month") or today.month
        year = int_param(request.query_params, "year") or today.year
        if not 1 <= month <= 12:
            raise ValidationError({"month": "Must be between 1 and 12."})
 
        # {category_id: budget amount} for this month
        budgets = {
            b.category_id: b.amount
            for b in Budget.objects.filter(category__household=household, month=month, year=year)
        }
        # {category_id: total spent} for this month, summed by the database
        spent_by_category = {
            row["category"]: row["total"]
            for row in Expense.objects.filter(
                household=household, date__year=year, date__month=month
            )
            .values("category")
            .annotate(total=Sum("amount"))
        }
 
        rows = []
        total_budget = total_spent = Decimal("0.00")
        for category in Category.objects.filter(household=household).order_by("name"):
            budget = budgets.get(category.id, Decimal("0.00"))
            spent = spent_by_category.get(category.id, Decimal("0.00"))
            total_budget += budget
            total_spent += spent
            rows.append({
                "category_id": category.id,
                "category": category.name,
                "budget": money(budget),
                "spent": money(spent),
                "remaining": money(budget - spent),
            })
 
        return Response({
            "month": month,
            "year": year,
            "total_budget": money(total_budget),
            "total_spent": money(total_spent),
            "total_remaining": money(total_budget - total_spent),
            "categories": rows,
        })

