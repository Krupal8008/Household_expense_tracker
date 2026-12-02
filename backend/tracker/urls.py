from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    BudgetViewSet,
    CategoryViewSet,
    ExpenseViewSet,
    HouseholdCreateView,
    HouseholdMembersView,
    JoinHouseholdView,
    MeView,
    RegenerateInviteCodeView,
    ForgotPasswordView,
    ResetPasswordView,
    RegisterView,
    SummaryView,
)

# The router builds list/create/detail/update/delete URLs for each ViewSet.
# basename is required because our ViewSets use get_queryset() instead of a queryset attribute.
router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("budgets", BudgetViewSet, basename="budget")
router.register("expenses", ExpenseViewSet, basename="expense")
 
urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("auth/login/", TokenObtainPairView.as_view()),
    path("auth/refresh/", TokenRefreshView.as_view()),
    path("me/", MeView.as_view()),
    path("household/", HouseholdCreateView.as_view()),
    path("household/join/", JoinHouseholdView.as_view()),
    path("household/members/",HouseholdMembersView.as_view(),),
    path("household/invite-code/", RegenerateInviteCodeView.as_view()),
    path("auth/forgot-password/", ForgotPasswordView.as_view()),
    path("auth/reset-password/", ResetPasswordView.as_view()),
    path("summary/", SummaryView.as_view()),
    path("", include(router.urls)),
]
