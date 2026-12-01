from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import Profile


def is_owner(user, household_id=None):

    if not user or not user.is_authenticated:
        return False

    profiles = Profile.objects.filter(
        user=user,
        role=Profile.Role.OWNER
    )

    if household_id is not None:
        profiles = profiles.filter(
            household_id=household_id
        )

    return profiles.exists()


class OwnerCanChange(BasePermission):

    message = "Only the household owner can do this."

    def has_permission(self, request, view):

        if not request.user.is_authenticated:
            return False

        if request.method in SAFE_METHODS:
            return True

        return is_owner(request.user)


class OwnExpenseOrOwner(BasePermission):

    message = (
        "You can only change expenses you added "
        "or expenses managed by your household owner."
    )

    def has_permission(self, request, view):
        return request.user.is_authenticated

    def has_object_permission(self, request, view, obj):

        profile = Profile.objects.filter(
            user=request.user,
            household_id=obj.household_id
        ).first()

        # User must belong to this expense's household.
        if profile is None:
            return False

        # All household members can view household expenses.
        if request.method in SAFE_METHODS:
            return True

        # Owner can change every expense in their household.
        if profile.role == Profile.Role.OWNER:
            return True

        # Members can change only their own expenses.
        return obj.created_by_id == request.user.id