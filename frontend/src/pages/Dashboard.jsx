
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import { formatErrors } from "../api/errors";
import { formatMoney } from "../utils/Format";

const MONTHS = [
  "January", "February", "March",
  "April", "May", "June",
  "July", "August", "September",
  "October", "November", "December",
];

export default function Dashboard() {
  const { user } = useAuth();

  const today = new Date();

  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const householdId = user?.profile?.household?.id;

  // Fetch summary and recent expenses whenever the month/year changes.
  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      if (!householdId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [summaryResponse, expenseResponse] =
          await Promise.all([
            api.get("/summary/", {
              params: { month, year },
            }),

            api.get("/expenses/", {
              params: { month, year },
            }),
          ]);

        if (ignore) return;

        setSummary(summaryResponse.data);

        // API returns newest expenses first.
        setExpenses(expenseResponse.data.slice(0, 5));

      } catch (err) {
        if (!ignore) {
          setError(formatErrors(err.response?.data));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, [householdId, month, year]);

  // A user must belong to a household before using the dashboard.
  if (!householdId) {
    return <Navigate to="/household" replace />;
  }

  const totalBudget = Number(summary?.total_budget || 0);
  const totalSpent = Number(summary?.total_spent || 0);
  const totalRemaining = Number(summary?.total_remaining || 0);

  const percentage =
    totalBudget > 0
      ? (totalSpent / totalBudget) * 100
      : 0;

  const progressWidth = Math.min(
    Math.max(percentage, 0),
    100
  );

  return (
    <div className="page dashboard">

      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>

          <p>
            Welcome, {user.username}!
            {" "}Here's your household's financial overview.
          </p>
        </div>

        <Link to="/expenses" className="dashboard-link">
          + Add / View Expenses
        </Link>
      </div>

      {/* Month and year selection */}
      <div className="toolbar">

        <div>
          <label htmlFor="month">Month</label>

          <select
            id="month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="year">Year</label>

          <select
            id="year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[today.getFullYear() - 1,
              today.getFullYear(),
              today.getFullYear() + 1].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <p>Loading dashboard...</p>
      ) : summary ? (
        <>
          {/* Summary cards */}
          <div className="dashboard-stats">

            <div className="card">
              <p>Total Budget</p>
              <h2>{formatMoney(totalBudget)}</h2>
            </div>

            <div className="card">
              <p>Total Spent</p>
              <h2>{formatMoney(totalSpent)}</h2>
            </div>

            <div className="card">
              <p>Remaining</p>
              <h2>{formatMoney(totalRemaining)}</h2>
            </div>

            <div className="card">
              <p>Budget Used</p>
              <h2>{percentage.toFixed(1)}%</h2>
            </div>

          </div>

          {/* Overall spending progress */}
          <div className="card">
            <h2>Overall Budget Usage</h2>

            <div className="progress-track">
              <div
                className={`progress-fill ${
                  percentage > 100
                    ? "over"
                    : percentage >= 80
                    ? "warning"
                    : "safe"
                }`}
                style={{ width: `${progressWidth}%` }}
              />
            </div>

            <p>
              {formatMoney(totalSpent)} spent out of{" "}
              {formatMoney(totalBudget)}
            </p>
          </div>

          {/* Category-wise budget breakdown */}
          <div className="card">
            <h2>Category Breakdown</h2>

            {summary.categories.length === 0 ? (
              <p>No categories available. Add categories on the Budgets page.</p>
            ) : (
              summary.categories.map((category) => {
                const budget = Number(category.budget);
                const spent = Number(category.spent);

                const percent =
                  budget > 0 ? (spent / budget) * 100 : 0;

                const width = Math.min(
                  Math.max(percent, 0),
                  100
                );

                const status =
                  percent > 100
                    ? "over"
                    : percent >= 80
                    ? "warning"
                    : "safe";

                return (
                  <div
                    className="category-progress"
                    key={category.category_id}
                  >
                    <div className="category-heading">
                      <strong>{category.category}</strong>

                      <span>
                        {formatMoney(spent)} /{" "}
                        {formatMoney(budget)}
                      </span>
                    </div>

                    <div className="progress-track">
                      <div
                        className={`progress-fill ${status}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>

                    <small>
                      {budget > 0
                        ? `${percent.toFixed(1)}% used`
                        : "No budget set"}
                      {" "} · Remaining:{" "}
                      {formatMoney(category.remaining)}
                    </small>
                  </div>
                );
              })
            )}
          </div>

          {/* Recent expenses */}
          <div className="card">
            <div className="recent-header">
              <h2>Recent Expenses</h2>
              <Link to="/expenses">View All</Link>
            </div>

            {expenses.length === 0 ? (
              <p>No expenses recorded for this month.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {expenses.map((expense) => (
                      <tr key={expense.id}>
                        <td>{expense.title}</td>

                        <td>
                          {expense.category_name}
                        </td>

                        <td>{expense.date}</td>

                        <td>
                          {formatMoney(expense.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </>
      ) : (
        <p>Dashboard data is unavailable.</p>
      )}
    </div>
  );
}
