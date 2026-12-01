import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import api from "../api/client";
import { formatErrors } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { formatMoney } from "../utils/Format";
import ExpenseForm from "../components/ExpenseForm";
 
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
 
export default function Expenses() {
  const { user } = useAuth();
  const householdId = user.profile?.household?.id;
  const isOwner = user.profile?.role === "owner";
 
  const today = new Date();
  const thisYear = today.getFullYear();
  const YEARS = [thisYear - 1, thisYear, thisYear + 1];
 
  // Filters
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(thisYear);
  const [categoryFilter, setCategoryFilter] = useState(""); // "" means all categories
 
  // Data from the API
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
 
  const [editing, setEditing] = useState(null); // the expense being edited, or null
  const [error, setError] = useState(""); // errors from save / delete
  const [loadError, setLoadError] = useState(""); // errors from fetching data
  // which filters the expenses on screen belong to
  const [loadedKey, setLoadedKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
 
  const reload = () => setRefresh((n) => n + 1);
 
  // Fetch whenever the page opens or a filter / refresh counter changes
  useEffect(() => {
    let ignore = false; // ignore slow, outdated responses
 
    async function load() {
      if (!householdId) return;
 
      try {
        const params = { month, year };
        if (categoryFilter) params.category = categoryFilter;
 
        const [catRes, expRes] = await Promise.all([
          api.get("/categories/"),
          api.get("/expenses/", { params }), // Axios turns params into ?month=11&year=2026
        ]);
        if (ignore) return;
        setCategories(catRes.data);
        setExpenses(expRes.data);
        setLoadedKey(`${month}-${year}-${categoryFilter}`);
        setLoadError(""); // this load worked, so drop any old load error
      } catch (err) {
        if (!ignore) setLoadError(formatErrors(err.response?.data));
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
 
    return () => {
      ignore = true;
    };
  }, [householdId, month, year, categoryFilter, refresh]);
 
  // switching a filter starts fresh, without messages from the old one
  function changeFilter(setter, value) {
    setError("");
    setLoadError("");
    setter(value);
  }
 
  function handleSaved() {
    setEditing(null);
    reload();
  }
 
  function startEdit(expense) {
    setEditing(expense);
    window.scrollTo({ top: 0, behavior: "smooth" }); // the form is at the top of the page
  }
 
  async function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    setError("");
    try {
      await api.delete(`/expenses/${expense.id}/`);
      if (editing?.id === expense.id) setEditing(null);
      reload();
    } catch (err) {
      setError(formatErrors(err.response?.data));
    }
  }
 
  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
 
  // true while the rows we have belong to different filters than the ones selected
  const isStale = loadedKey !== `${month}-${year}-${categoryFilter}`;
 
  // must come after all the hooks above
  if (!householdId) return <Navigate to="/household" replace />;
 
  if (loading) return <p className="page">Loading...</p>;
 
  return (
    <div className="page">
      <h1>Expenses</h1>
      {loadError && <div className="error">{loadError}</div>}
      {error && <div className="error">{error}</div>}
 
      <div className="card">
        <h2>{editing ? "Edit expense" : "Add expense"}</h2>
        {categories.length === 0 ? (
          <p>
            There are no categories yet. {isOwner ? "Add some on the " : "Ask the owner to add some on the "}
            <Link to="/budgets">Budgets page</Link>.
          </p>
        ) : (
          <ExpenseForm
            // a new key makes React build a fresh form when you switch between add and edit
            key={editing ? editing.id : "new"}
            categories={categories}
            initial={editing}
            onSaved={handleSaved}
            onCancel={() => setEditing(null)}
            onError={setError}
          />
        )}
      </div>
 
      <div className="card">
        <h2>
          {MONTHS[month - 1]} {year}
        </h2>
 
        <div className="toolbar">
          <div>
            <label htmlFor="month">Month</label>
            <select id="month" value={month} onChange={(e) => changeFilter(setMonth, Number(e.target.value))}>
              {MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="year">Year</label>
            <select id="year" value={year} onChange={(e) => changeFilter(setYear, Number(e.target.value))}>
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="categoryFilter">Category</label>
            <select
              id="categoryFilter"
              value={categoryFilter}
              onChange={(e) => changeFilter(setCategoryFilter, e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
 
        {isStale ? (
          <p>{loadError ? "Expenses could not be loaded." : "Loading expenses..."}</p>
        ) : expenses.length === 0 ? (
          <p>
            No expenses for {MONTHS[month - 1]} {year}.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Added by</th>
                  <th className="right">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => {
                  // owners can change anything; members only the expenses they added
                  const canChange = isOwner || expense.created_by === user.id;
                  return (
                    <tr key={expense.id}>
                      <td>{expense.date.split("-").reverse().join("-")}</td>
                      <td>
                        {expense.title}
                        {expense.description && <div className="muted">{expense.description}</div>}
                      </td>
                      <td>{expense.category_name}</td>
                      <td>{expense.created_by_name ?? "-"}</td>
                      <td className="right">{formatMoney(expense.amount)}</td>
                      <td>
                        {canChange && (
                          <>
                            <button className="secondary" onClick={() => startEdit(expense)}>
                              Edit
                            </button>{" "}
                            <button className="danger" onClick={() => handleDelete(expense)}>
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="4" className="total">
                    Total
                  </td>
                  <td className="right total">{formatMoney(total)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
 