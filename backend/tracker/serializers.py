from django.contrib.auth import get_user_model,password_validation
from rest_framework import serializers
from .models import Budget, Category, Expense, Household, Profile
# this file transform the data from model to json which ither part of the project communicate with and vise versa

User = get_user_model()

# Return the logged-in user's household, or a clear error if no house.
def get_household(serializer):
    household = serializer.context["request"].user.profile.household
    if household is None:
        raise serializers.ValidationError("Create or join a household first.")
    return household

#shared by multiple class for validation, it checks if category in the house o r no
class CategoryOfHouseholdMixin:
    def validate_category(self, category):
        if category.household_id != get_household(self).id:
            raise serializers.ValidationError("Category not found.")
        return category


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]   
    #manually validatong because household isnt serialized so django will skip validation set in the model 
    def validate_name(self, value):
        household = get_household(self)
        duplicates = Category.objects.filter(household=household, name__iexact=value)
        if self.instance:  # editing: ignore the category itself
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError("Category name already exists.")
        return value

class BudgetSerializer(CategoryOfHouseholdMixin,serializers.ModelSerializer):
    class Meta:
        model = Budget
        fields = ["id", "category", "amount", "month", "year"]


    
class ExpenseSerializer(CategoryOfHouseholdMixin, serializers.ModelSerializer):
    #foreing key only store the id number not the name. To display the namee we import it from category table
    category_name = serializers.CharField(source="category.name", read_only=True)
    created_by_name = serializers.CharField(
        source="created_by.username", read_only=True, default=None
    )

    class Meta:
        model = Expense
        fields = ["id", "title", "amount", "date", "description",
                  "category", "category_name", "created_by", "created_by_name"]
        read_only_fields = ["created_by"]

class HouseholdSerializer(serializers.ModelSerializer):
    class Meta:
        model = Household
        fields = ["id", "house_name", "invite_code", "created_at"]
        read_only_fields = ["invite_code", "created_at"] 

class JoinHouseholdSerializer(serializers.Serializer):
    invite_code = serializers.CharField(max_length=12)
 
    def validate_invite_code(self, value):
        try:
            #checkas the value from db
            return Household.objects.get(invite_code=value)
        except Household.DoesNotExist:
            raise serializers.ValidationError("Invalid invite code.")
        

class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True, allow_blank=False)
    # client can write password not view it. response is never sent from this field
    password = serializers.CharField(write_only=True)
 
    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
 
    def validate_password(self, value):
        password_validation.validate_password(value)  
        return value
 
    def create(self, validated_data):
        # create_user hashes password, plain save would store it as text
        user = User.objects.create_user(**validated_data)
        Profile.objects.create(user=user)  # household stays empty until they create/join
        return user
    
    
class ProfileSerializer(serializers.ModelSerializer):
    household = HouseholdSerializer(read_only=True) 
    class Meta:
        model = Profile
        fields = ["role", "household"]


class MeSerializer(serializers.ModelSerializer):
    #GET /api/me/: who is logged in, and which household are they in 
    profile = ProfileSerializer(read_only=True) 
    class Meta:
        model = User
        fields = ["id", "username", "email", "profile"]

class HouseholdMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(
        source="user.id",
        read_only=True
    )
    username = serializers.CharField(
        source="user.username",
        read_only=True
    )
    class Meta:
        model = Profile
        fields = ["user_id","username","role"]
