
from datetime import date

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import (
    Household,
    Profile,
    Category,
    Budget,
    Expense,
)

User = get_user_model()


class HouseholdPermissionTests(APITestCase):

    def setUp(self):

        # Create two different households.
        self.house_a = Household.objects.create(
            house_name="Household A"
        )

        self.house_b = Household.objects.create(
            house_name="Household B"
        )

        # Create three users.
        self.alice = User.objects.create_user(
            username="alice",
            password="TestPassword123!"
        )

        self.bob = User.objects.create_user(
            username="bob",
            password="TestPassword123!"
        )

        self.charlie = User.objects.create_user(
            username="charlie",
            password="TestPassword123!"
        )

        # Alice is owner of Household A.
        Profile.objects.create(
            user=self.alice,
            household=self.house_a,
            role=Profile.Role.OWNER
        )

        # Bob is a member of Household A.
        Profile.objects.create(
            user=self.bob,
            household=self.house_a,
            role=Profile.Role.MEMBER
        )

        # Charlie belongs to Household B.
        Profile.objects.create(
            user=self.charlie,
            household=self.house_b,
            role=Profile.Role.MEMBER
        )

        # Create categories.
        self.food_a = Category.objects.create(
            name="Food",
            household=self.house_a
        )

        self.food_b = Category.objects.create(
            name="Food",
            household=self.house_b
        )

        # Create a budget for Household A.
        self.budget = Budget.objects.create(
            category=self.food_a,
            amount="5000.00",
            month=12,
            year=2026
        )

        # Alice's expense.
        self.alice_expense = Expense.objects.create(
            title="Groceries",
            amount="800.00",
            date=date(2026, 12, 5),
            description="Weekly groceries",
            category=self.food_a,
            household=self.house_a,
            created_by=self.alice
        )

        # Bob's expense.
        self.bob_expense = Expense.objects.create(
            title="Vegetables",
            amount="1200.00",
            date=date(2026, 12, 6),
            description="Vegetable shopping",
            category=self.food_a,
            household=self.house_a,
            created_by=self.bob
        )

        # Charlie's expense in another household.
        self.charlie_expense = Expense.objects.create(
            title="Dinner",
            amount="500.00",
            date=date(2026, 12, 6),
            description="Dinner",
            category=self.food_b,
            household=self.house_b,
            created_by=self.charlie
        )

    # ----------------------------------
    # CATEGORY PERMISSION TESTS
    # ----------------------------------

    def test_member_can_view_categories(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.get("/api/categories/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_member_cannot_create_category(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.post(
            "/api/categories/",
            {"name": "Transport"},
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_owner_can_create_category(self):

        self.client.force_authenticate(user=self.alice)

        response = self.client.post(
            "/api/categories/",
            {"name": "Transport"},
            format="json"
        )

        self.assertEqual(response.status_code, 201)

    # ----------------------------------
    # BUDGET PERMISSION TESTS
    # ----------------------------------

    def test_member_can_view_budgets(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.get("/api/budgets/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_member_cannot_create_budget(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.post(
            "/api/budgets/",
            {
                "category": self.food_a.id,
                "amount": "3000.00",
                "month": 11,
                "year": 2026
            },
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    # ----------------------------------
    # EXPENSE PERMISSION TESTS
    # ----------------------------------

    def test_member_can_view_household_expenses(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.get("/api/expenses/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)

    def test_member_can_edit_own_expense(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.patch(
            f"/api/expenses/{self.bob_expense.id}/",
            {"title": "Updated Vegetables"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

    def test_member_cannot_edit_another_members_expense(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.patch(
            f"/api/expenses/{self.alice_expense.id}/",
            {"title": "Unauthorized Update"},
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_owner_can_edit_member_expense(self):

        self.client.force_authenticate(user=self.alice)

        response = self.client.patch(
            f"/api/expenses/{self.bob_expense.id}/",
            {"title": "Owner Updated Expense"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

    def test_member_can_create_expense(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.post(
            "/api/expenses/",
            {
                "title": "Milk",
                "amount": "100.00",
                "date": "2026-12-10",
                "description": "Milk purchase",
                "category": self.food_a.id
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        expense = Expense.objects.get(
            title="Milk",
            household=self.house_a
        )

        self.assertEqual(expense.created_by, self.bob)
        self.assertEqual(expense.household, self.house_a)

    def test_member_cannot_use_another_households_category(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.post(
            "/api/expenses/",
            {
                "title": "Unauthorized Expense",
                "amount": "100.00",
                "date": "2026-12-10",
                "category": self.food_b.id
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

    # ----------------------------------
    # HOUSEHOLD ISOLATION TESTS
    # ----------------------------------

    def test_other_household_cannot_view_expense(self):

        self.client.force_authenticate(user=self.charlie)

        response = self.client.get(
            f"/api/expenses/{self.alice_expense.id}/"
        )

        self.assertEqual(response.status_code, 404)

    def test_other_household_cannot_view_categories(self):

        self.client.force_authenticate(user=self.charlie)

        response = self.client.get("/api/categories/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

        self.assertEqual(
            response.data[0]["id"],
            self.food_b.id
        )

    # ----------------------------------
    # DASHBOARD SUMMARY TEST
    # ----------------------------------

    def test_summary_returns_correct_totals(self):

        self.client.force_authenticate(user=self.bob)

        response = self.client.get(
            "/api/summary/?month=12&year=2026"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data["total_budget"],
            "5000.00"
        )

        self.assertEqual(
            response.data["total_spent"],
            "2000.00"
        )

        self.assertEqual(
            response.data["total_remaining"],
            "3000.00"
        )

        self.assertEqual(
            response.data["categories"][0]["category"],
            "Food"
        )

    # ----------------------------------
    # AUTHENTICATION TEST
    # ----------------------------------

    def test_unauthenticated_user_cannot_view_expenses(self):

        response = self.client.get("/api/expenses/")

        self.assertEqual(response.status_code, 401)

    def test_other_household_members_are_not_visible(self):

        self.client.force_authenticate(user=self.charlie)

        response = self.client.get("/api/household/members/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

        self.assertEqual(
            response.data[0]["username"],
            "charlie"
        )
    def test_owner_can_regenerate_invite_code(self):
 
        old_code = self.house_a.invite_code
        self.client.force_authenticate(user=self.alice)
 
        response = self.client.post("/api/household/invite-code/")
 
        self.assertEqual(response.status_code, 200)
        self.house_a.refresh_from_db()
        self.assertNotEqual(self.house_a.invite_code, old_code)
        self.assertEqual(
            response.data["invite_code"],
            self.house_a.invite_code
        )
 
    def test_member_cannot_regenerate_invite_code(self):
 
        old_code = self.house_a.invite_code
        self.client.force_authenticate(user=self.bob)
 
        response = self.client.post("/api/household/invite-code/")
 
        self.assertEqual(response.status_code, 403)
        self.house_a.refresh_from_db()
        self.assertEqual(self.house_a.invite_code, old_code)
 
    def test_old_invite_code_stops_working(self):
 
        old_code = self.house_a.invite_code
        self.client.force_authenticate(user=self.alice)
        self.client.post("/api/household/invite-code/")
 
        newcomer = User.objects.create_user(
            username="dana",
            password="TestPassword123!"
        )
        self.client.force_authenticate(user=newcomer)
 
        response = self.client.post(
            "/api/household/join/",
            {"invite_code": old_code},
            format="json"
        )
 
        self.assertEqual(response.status_code, 400)
 