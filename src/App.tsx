import { useState, useEffect } from "react";

type Survey = {
  id: string;
  title: string;
  description: string;
  score: number | null;
};

type SurveyForm = {
  title: string;
  description: string;
  score: string; // form input is string
};

export default function App() {
  const API_URL = "https://survey-php-api-474242787836.europe-west2.run.app";

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/surveys`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setSurveys(data);
      } catch (err) {
        console.error("Failed to load surveys:", err);
      }
    };

    load();
  }, []);

  const [form, setForm] = useState<SurveyForm>({
    title: "",
    description: "",
    score: "",
  });

  const [surveys, setSurveys] = useState<Survey[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim()) {
      alert("Title is required!");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      score: form.score === "" ? null : Number(form.score),
    };

    try {
      if (editingId) {
        // UPDATE (PUT)
        const res = await fetch(`${API_URL}/surveys/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }

        const updated = await res.json();

        // replace the item, don't add
        setSurveys((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s))
        );

        setEditingId(null);
        setForm({ title: "", description: "", score: "" });
        return;
      }

      // CREATE (POST)
      const res = await fetch(`${API_URL}/surveys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const created = await res.json();
      setSurveys((prev) => [created, ...prev]);
      setForm({ title: "", description: "", score: "" });
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/surveys/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      setSurveys((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleEdit = (survey: Survey) => {
    setEditingId(survey.id);
    setForm({
      title: survey.title,
      description: survey.description,
      score: survey.score === null ? "" : String(survey.score),
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ title: "", description: "", score: "" });
  };

  return (
    <div style={{ padding: "2rem", maxWidth: "700px" }}>
      <h1>Survey CRUD Practice</h1>

      <form onSubmit={handleSubmit} style={{ marginTop: "1rem" }}>
        <div style={{ marginBottom: "1rem" }}>
          <label>Title</label>
          <br />
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Onboarding survey"
          />
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <label>Description</label>
          <br />
          <textarea
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="What is this survey about?"
          />
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <label>Score</label>
          <br />
          <input
            type="number"
            name="score"
            value={form.score}
            onChange={handleChange}
            placeholder="1-10"
          />
        </div>

        <button type="submit">{editingId ? "Update" : "Save"}</button>

        {editingId && (
          <button
            type="button"
            onClick={handleCancelEdit}
            style={{ marginLeft: "0.5rem" }}
          >
            Cancel
          </button>
        )}
      </form>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Saved Surveys (Read)</h2>

      {surveys.length === 0 ? (
        <p>No surveys yet. Add one above.</p>
      ) : (
        <ul style={{ paddingLeft: "1.2rem" }}>
          {surveys.map((s) => (
            <li key={s.id} style={{ marginBottom: "1rem" }}>
              <strong>{s.title}</strong>
              <div>{s.description || <em>No description</em>}</div>
              <div>Score: {s.score ?? <em>None</em>}</div>
              <div style={{ marginTop: ".5rem" }}>
                <button type="button" onClick={() => handleDelete(s.id)}>
                  Delete
                </button>
                <button type="button" onClick={() => handleEdit(s)}>
                  Edit
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
