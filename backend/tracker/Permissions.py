from rest_framework.permissions import SAFE_METHODS, BasePermission
 
from .models import Profile
 
# SAFE_METHODS = GET, HEAD, OPTIONS: requests that only READ data.
 
 
def is_owner(user):
    profile = Profile.objects.filter(user=user).first()
    return bool(profile and profile.role == Profile.Role.OWNER)
 
 
class OwnerCanChange(BasePermission):
    """Everyone in the household can read. Only the owner can create, edit or delete.
    Used for categories and budgets (household-level planning)."""
 
    message = "Only the household owner can do this."
 
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or is_owner(request.user)
 
 
class OwnExpenseOrOwner(BasePermission):
    """Members can edit or delete only the expenses they added.
    The owner can edit or delete any expense in the household."""
 
    message = "You can only change expenses you added."
 
    # runs for single-object requests (edit and delete of one expense)
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.created_by_id == request.user.id or is_owner(request.user)
 