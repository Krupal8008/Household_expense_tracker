from django.shortcuts import render
from rest_framework import generics, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import ValidationError,PermissionDenied
from .models import (
    Category,
    Budget,
    Expense,
    Household,
    Profile
)
from .serializers import (
    RegisterSerializer,
    CategorySerializer,
    BudgetSerializer,
    ExpenseSerializer,
    HouseholdSerializer,
    JoinHouseholdSerializer,
    MeSerializer
)
from .permissions import IsSameHousehold

#registering a user 
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


#creating a household 
class HouseholdCreateView(generics.CreateAPIView):
    serializer_class = HouseholdSerializer
    permission_classes = [IsAuthenticated]  #household can only be craeted if they have registered 
    def perform_create(self, serializer):
        #gets users profile or creates one it doesnt exists
        profile, created = Profile.objects.get_or_create(
            user=self.request.user
        )
        # one user == one house
        if profile.household_id is not None:
            raise ValidationError(
                "You already belong to a household."
            )
        household = serializer.save()
        profile.household = household
        profile.role = Profile.Role.OWNER
        #changes the default value added when auto createing a new id to actual values
        #the user who registers the house automatically gets the owner role  with this 
        profile.save(
            update_fields=["household", "role"]
        )

