import { useState } from "react";
import api from "../api/client";
import { formatErrors } from "../api/errors";

// Today's date as YYYY-MM-DD in the user's LOCAL time zone.
// (toISOString() uses UTC, which gives yesterday's date for part of the night in India.)
function todayLocal() {
  const pad = (n) => String(n).padStart(2, "0");
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// One form for BOTH adding and editing:
//   initial = null     -> add a new expense
//   initial = expense  -> edit that expense
// The parent page passes data in as props and gets told about results via callbacks.
export default function ExpenseForm({ categories, initial, onSaved, onCancel, onError }) {
  const editing = Boolean(initial);

  // Each field starts from the expense being edited, or from a sensible default
  const [title, setTitle] = useState(initial?.title ?? "");
  const [amount, setAmount] = useState(initial?.amount ?? "");
  const [date, setDate] = useState(initial?.date ?? todayLocal());
  const [categoryId, setCategoryId] = useState(initial?.category ?? categories[0]?.id ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    onError("");
    setSaving(true);

    const payload = {
      title: title.trim(),
      amount,
      date,
      category: Number(categoryId),
      description,
    };

    try {
      if (editing) {
        await api.patch(`/expenses/${initial.id}/`, payload);
      } else {
        await api.post("/expenses/", payload);
        // clear the typed fields, but keep date and category to make the next entry quick
        setTitle("");
        setAmount("");
        setDescription("");
      }
      onSaved();
    } catch (err) {
      onError(formatErrors(err.response?.data));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} autoComplete="off">
      <div className="form-grid">
        <div>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Vegetables"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            required
          />
        </div>

        <div>
          <label htmlFor="amount">Amount (₹)</label>
          <input
            id="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="wide">
          <label htmlFor="description">Note (optional)</label>
          <input
            id="description"
            value={description}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="wide">
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : editing ? "Save changes" : "Add expense"}
          </button>{" "}
          {editing && (
            <button type="button" className="secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
