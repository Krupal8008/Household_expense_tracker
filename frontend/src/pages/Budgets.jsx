import { useEffect, useState } from "react";
import api from "../api/client";
import { formatErrors } from "../api/errors";
 
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
 
// One table row = one category. It receives data through PROPS from the page
// and keeps only its own typing in local state.
function BudgetRow({ category, budget, month, year, onChange, onError }) {
  // useState only uses this starting value the FIRST time the row appears.
  // That is why the page must not show rows until the right month's data has loaded.
  const [value, setValue] = useState(budget ? budget.amount : "");
  const [saving, setSaving] = useState(false);
 
  async function save() {
    onError("");
    setSaving(true);
    try {
      if (budget) {
        // budget exists: update only the amount (PATCH = partial update)
        await api.patch(`/budgets/${budget.id}/`, { amount: value });
      } else {
        // no budget yet for this month: create one
        await api.post("/budgets/", { category: category.id, amount: value, month, year });
      }
      onChange(); // tell the page to reload its data
    } catch (err) {
      onError(formatErrors(err.response?.data));
    } finally {
      setSaving(false);
    }
  }
 
  async function remove() {
    if (!window.confirm(`Delete the category "${category.name}"?`)) return;
    onError("");
    try {
      await api.delete(`/categories/${category.id}/`);
      onChange();
    } catch (err) {
      // e.g. "This category has expenses, so it can't be deleted."
      onError(formatErrors(err.response?.data));
    }
  }
 
  return (
    <tr>
      <td>{category.name}</td>
      <td>
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </td>
      <td>
        <button onClick={save} disabled={saving || value === ""}>
          {saving ? "Saving..." : "Save"}
        </button>{" "}
        <button className="danger" onClick={remove}>
          Delete
        </button>
      </td>
    </tr>
  );
}
 
export default function Budgets() {
  const today = new Date();
  const thisYear = today.getFullYear();
  const YEARS = [thisYear - 1, thisYear, thisYear + 1];
 
  const [month, setMonth] = useState(today.getMonth() + 1); // JS months are 0-11, ours are 1-12
  const [year, setYear] = useState(thisYear);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  // Which month/year the budgets above belong to. Compared with the selected
  // month to know whether the data on screen is current or still loading.
  const [loadedPeriod, setLoadedPeriod] = useState(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0); // bump this number to reload the data
 
  const reload = () => setRefresh((n) => n + 1);
 
  // Fetch data when the page opens, and again whenever month, year or refresh changes
  useEffect(() => {
    let ignore = false; // becomes true if this run is replaced by a newer one
 
    async function load() {
      try {
        const [catRes, budRes] = await Promise.all([
          api.get("/categories/"),
          api.get(`/budgets/?month=${month}&year=${year}`),
        ]);
        if (ignore) return; // an older, slower response must not overwrite newer data
        setCategories(catRes.data);
        setBudgets(budRes.data);
        setLoadedPeriod({ month, year });
      } catch (err) {
        if (!ignore) setError(formatErrors(err.response?.data));
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
 
    // cleanup: runs before the next run of this effect (or when leaving the page)
    return () => {
      ignore = true;
    };
  }, [month, year, refresh]);
 
  async function addCategory(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/categories/", { name: newName.trim() });
      setNewName("");
      reload();
    } catch (err) {
      setError(formatErrors(err.response?.data));
    }
  }
 
  // Handy for a first run and for demos: creates five common categories
  async function addStarters() {
    setError("");
    try {
      for (const name of ["Food", "Rent", "Transport", "Utilities", "Other"]) {
        await api.post("/categories/", { name });
      }
      reload();
    } catch (err) {
      setError(formatErrors(err.response?.data));
    }
  }
 
  // Look up a category's budget by id: { 3: {...budget}, 5: {...budget} }
  const budgetByCategory = Object.fromEntries(budgets.map((b) => [b.category, b]));
 
  // true while the budgets on screen belong to a different month than the one selected
  const isStale =
    !loadedPeriod || loadedPeriod.month !== month || loadedPeriod.year !== year;
 
  if (loading) return <p className="page">Loading...</p>;
 
  return (
    <div className="page">
      <h1>Budgets</h1>
      {error && <div className="error">{error}</div>}
 
      <div className="card">
        <h2>Add a category</h2>
        <form className="toolbar" onSubmit={addCategory}>
          <div>
            <label htmlFor="newName">Name</label>
            <input
              id="newName"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Groceries"
              required
            />
          </div>
          <button type="submit">Add</button>
        </form>
      </div>
 
      <div className="card">
        <h2>Monthly budgets</h2>
        <div className="toolbar">
          <div>
            <label htmlFor="month">Month</label>
            <select id="month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="year">Year</label>
            <select id="year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
 
        {categories.length === 0 ? (
          <div>
            <p>No categories yet. Add your own above, or start with a ready-made set.</p>
            <button onClick={addStarters}>Add starter categories</button>
          </div>
        ) : isStale ? (
          <p>Loading budgets...</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Budget for {MONTHS[month - 1]}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <BudgetRow
                  // changing the key makes React rebuild the row, resetting its typed value
                  key={`${category.id}-${month}-${year}`}
                  category={category}
                  budget={budgetByCategory[category.id]}
                  month={month}
                  year={year}
                  onChange={reload}
                  onError={setError}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
 