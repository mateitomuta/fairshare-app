import React, { useState, useEffect } from "react";

// --- STYLES (Modern Travel Theme) ---
const theme = {
  primary: "#2563eb", // Blue
  secondary: "#7c3aed", // Purple
  success: "#10b981", // Green
  danger: "#ef4444", // Red
  bg: "#f8fafc",
  card: "#ffffff",
  text: "#1e293b",
  muted: "#64748b",
};

export default function App() {
  const [participants, setParticipants] = useState<string[]>(() => {
    const saved = localStorage.getItem("participants");
    return saved ? JSON.parse(saved) : [];
  });

  const [expenses, setExpenses] = useState<any[]>(() => {
    const saved = localStorage.getItem("expenses");
    return saved ? JSON.parse(saved) : [];
  });

  const [newName, setNewName] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payer, setPayer] = useState("");

  useEffect(() => {
    localStorage.setItem("participants", JSON.stringify(participants));
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }, [participants, expenses]);

  const addParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName && !participants.includes(newName)) {
      setParticipants([...participants, newName]);
      if (!payer) setPayer(newName);
      setNewName("");
    }
  };

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (description && amount && payer) {
      const newExpense = {
        id: Date.now(),
        description,
        amount: parseFloat(amount),
        payer,
        date: new Date().toLocaleDateString(),
      };
      setExpenses([...expenses, newExpense]);
      setDescription("");
      setAmount("");
    }
  };

  // --- LOGIC: BALANCES & "THE WHY" ---
  const getSummary = () => {
    const summary: {
      [key: string]: { spent: number; share: number; items: string[] };
    } = {};
    participants.forEach(
      (p) => (summary[p] = { spent: 0, share: 0, items: [] })
    );

    expenses.forEach((exp) => {
      summary[exp.payer].spent += exp.amount;
      const perPerson = exp.amount / participants.length;
      participants.forEach((p) => {
        summary[p].share += perPerson;
        if (p !== exp.payer) {
          summary[p].items.push(
            `${exp.description} ($${perPerson.toFixed(2)})`
          );
        }
      });
    });
    return summary;
  };

  const calculateDebts = () => {
    const summary = getSummary();
    const balances = Object.keys(summary).map((name) => ({
      name,
      balance: summary[name].spent - summary[name].share,
    }));

    const debtors = balances
      .filter((b) => b.balance < -0.01)
      .sort((a, b) => a.balance - b.balance);
    const creditors = balances
      .filter((b) => b.balance > 0.01)
      .sort((a, b) => b.balance - a.balance);

    const settlements = [];
    let i = 0,
      j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amount = Math.min(
        Math.abs(debtors[i].balance),
        creditors[j].balance
      );
      settlements.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: amount.toFixed(2),
        reason: `Contributed $${summary[debtors[i].name].spent.toFixed(
          2
        )} vs their total share of $${summary[debtors[i].name].share.toFixed(
          2
        )}`,
      });
      debtors[i].balance += amount;
      creditors[j].balance -= amount;
      if (Math.abs(debtors[i].balance) < 0.01) i++;
      if (creditors[j].balance < 0.01) j++;
    }
    return settlements;
  };

  const summary = getSummary();
  const settlements = calculateDebts();

  return (
    <div
      style={{
        backgroundColor: theme.bg,
        minHeight: "100vh",
        padding: "20px",
        fontFamily: '"Inter", sans-serif',
        color: theme.text,
      }}
    >
      <header style={{ textAlign: "center", marginBottom: "30px" }}>
        <h1 style={{ fontSize: "28px", margin: "0" }}>🗺️ TripSplit Pro</h1>
        <p style={{ color: theme.muted }}>Group travel made easy</p>
      </header>

      {/* 1. ADD TRAVELERS */}
      <div style={cardStyle}>
        <h2 style={cardTitle}>👥 Travelers</h2>
        <form
          onSubmit={addParticipant}
          style={{ display: "flex", gap: "10px" }}
        >
          <input
            style={inputStyle}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name (e.g. Alice)"
          />
          <button style={buttonStyle}>Add</button>
        </form>
        <div
          style={{
            marginTop: "15px",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          {participants.map((p) => (
            <span key={p} style={badgeStyle}>
              {p}
            </span>
          ))}
        </div>
      </div>

      {/* 2. ADD EXPENSE */}
      <div style={cardStyle}>
        <h2 style={cardTitle}>💸 New Expense</h2>
        <form
          onSubmit={addExpense}
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <input
            style={inputStyle}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was it for?"
          />
          <div style={{ display: "flex", gap: "10px" }}>
            <input
              style={{ ...inputStyle, flex: 1 }}
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount ($)"
            />
            <select
              style={{ ...inputStyle, flex: 1 }}
              value={payer}
              onChange={(e) => setPayer(e.target.value)}
            >
              {participants.map((p) => (
                <option key={p} value={p}>
                  {p} paid
                </option>
              ))}
            </select>
          </div>
          <button
            style={{ ...buttonStyle, width: "100%" }}
            disabled={participants.length === 0}
          >
            Add Expense
          </button>
        </form>
      </div>

      {/* 3. SETTLEMENTS & "THE WHY" */}
      <div style={{ ...cardStyle, borderLeft: `6px solid ${theme.success}` }}>
        <h2 style={cardTitle}>✅ Final Settlement</h2>
        {settlements.length === 0 ? (
          <p style={{ color: theme.muted }}>
            No debts yet! Add expenses to see who owes what.
          </p>
        ) : (
          settlements.map((s, idx) => (
            <div key={idx} style={settlementRow}>
              <div>
                <span style={{ fontWeight: "bold", color: theme.primary }}>
                  {s.from}
                </span>
                <span> owes </span>
                <span style={{ fontWeight: "bold", color: theme.secondary }}>
                  {s.to}
                </span>
                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: "800",
                    margin: "5px 0",
                  }}
                >
                  ${s.amount}
                </div>
                <div style={{ fontSize: "12px", color: theme.muted }}>
                  <strong>Why:</strong> {s.reason}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 4. ACTIVITY LOG */}
      <div style={cardStyle}>
        <h2 style={cardTitle}>📜 Activity Log</h2>
        {expenses.length === 0 ? (
          <p style={{ color: theme.muted }}>No activity yet.</p>
        ) : (
          expenses
            .slice()
            .reverse()
            .map((exp) => (
              <div key={exp.id} style={activityRow}>
                <span>{exp.description}</span>
                <span style={{ fontWeight: "bold" }}>
                  ${exp.amount.toFixed(2)}{" "}
                  <small style={{ fontWeight: "normal", color: theme.muted }}>
                    by {exp.payer}
                  </small>
                </span>
              </div>
            ))
        )}
      </div>

      <button
        onClick={() => {
          if (confirm("Reset trip?")) {
            localStorage.clear();
            window.location.reload();
          }
        }}
        style={resetButton}
      >
        Reset All Data
      </button>
    </div>
  );
}

// --- STYLING OBJECTS ---
const cardStyle: React.CSSProperties = {
  background: theme.card,
  borderRadius: "16px",
  padding: "20px",
  marginBottom: "20px",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
};

const cardTitle: React.CSSProperties = {
  fontSize: "18px",
  marginBottom: "15px",
  marginTop: "0",
};

const inputStyle: React.CSSProperties = {
  padding: "12px",
  borderRadius: "8px",
  border: "1px solid #e2e8f0",
  fontSize: "16px",
  width: "100%",
  boxSizing: "border-box",
};

const buttonStyle: React.CSSProperties = {
  padding: "12px 20px",
  borderRadius: "8px",
  border: "none",
  backgroundColor: theme.primary,
  color: "white",
  fontWeight: "600",
  cursor: "pointer",
};

const badgeStyle: React.CSSProperties = {
  padding: "6px 12px",
  backgroundColor: "#dbeafe",
  color: theme.primary,
  borderRadius: "20px",
  fontSize: "14px",
  fontWeight: "500",
};

const settlementRow: React.CSSProperties = {
  padding: "15px 0",
  borderBottom: "1px solid #f1f5f9",
};

const activityRow: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  padding: "10px 0",
  borderBottom: "1px solid #f1f5f9",
  fontSize: "14px",
};

const resetButton: React.CSSProperties = {
  width: "100%",
  background: "none",
  border: "none",
  color: theme.danger,
  fontSize: "14px",
  marginTop: "20px",
  textDecoration: "underline",
  cursor: "pointer",
};
