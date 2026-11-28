from rest_framework.permissions import BasePermission
from .models import Profile

class IsSameHousehold(BasePermission):

    def has_object_permission(self, request, view, obj):

        profile = Profile.objects.filter(
            user=request.user
        ).first()

        #its checking if user or theri household exists
        if profile is None or profile.household_id is None:
            return False
        household_id = profile.household_id

        #checks if current objecy has house id if not it returns none
        obj_household_id = getattr(
            obj, "household_id", None
        )

        #tries to category object
        category = getattr(obj, "category", None) 

        #if current reqest dosnt have house id but has a category use category"s house id
        if obj_household_id is None and category is not None:
            obj_household_id = category.household_id

        # if category exist but its house id doesnt match to the requested house id return fasle 
        if category is not None:
            if category.household_id != household_id:
                return False

        return obj_household_id == household_id