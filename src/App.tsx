import React, { useState, useEffect } from "react";

export default function App() {
  // --- OFFLINE-FIRST STATE MANAGEMENT ---
  const [participants, setParticipants] = useState<string[]>(() => {
    const saved = localStorage.getItem("participants");
    return saved ? JSON.parse(saved) : [];
  });

  const [expenses, setExpenses] = useState<any[]>(() => {
    const saved = localStorage.getItem("expenses");
    return saved ? JSON.parse(saved) : [];
  });

  // Form states
  const [newName, setNewName] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payer, setPayer] = useState("");

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem("participants", JSON.stringify(participants));
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }, [participants, expenses]);

  // --- ACTIONS ---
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
    if (description && amount && payer && participants.length > 0) {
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

  const clearData = () => {
    if (window.confirm("Are you sure you want to clear all trip data?")) {
      setParticipants([]);
      setExpenses([]);
      localStorage.clear();
    }
  };

  // --- THE MATH: CALCULATING BALANCES ---
  const calculateDebts = () => {
    if (participants.length === 0) return [];

    const balances: { [key: string]: number } = {};
    participants.forEach((p) => (balances[p] = 0));

    expenses.forEach((expense) => {
      balances[expense.payer] += expense.amount;
      const splitAmount = expense.amount / participants.length;
      participants.forEach((p) => (balances[p] -= splitAmount));
    });

    const debtors: { person: string; amount: number }[] = [];
    const creditors: { person: string; amount: number }[] = [];

    Object.keys(balances).forEach((person) => {
      if (balances[person] < -0.01)
        debtors.push({ person, amount: Math.abs(balances[person]) });
      if (balances[person] > 0.01)
        creditors.push({ person, amount: balances[person] });
    });

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const settlements = [];
    let d = 0;
    let c = 0;

    while (d < debtors.length && c < creditors.length) {
      const debtor = debtors[d];
      const creditor = creditors[c];

      const settledAmount = Math.min(debtor.amount, creditor.amount);

      settlements.push({
        from: debtor.person,
        to: creditor.person,
        amount: settledAmount.toFixed(2),
      });

      debtor.amount -= settledAmount;
      creditor.amount -= settledAmount;

      if (debtor.amount < 0.01) d++;
      if (creditor.amount < 0.01) c++;
    }

    return settlements;
  };

  const settlements = calculateDebts();

  // --- UI RENDER ---
  return (
    <div
      style={{
        maxWidth: "600px",
        margin: "0 auto",
        fontFamily: "sans-serif",
        padding: "20px",
      }}
    >
      <h2>🏕️ Offline Trip Splitter</h2>

      <section
        style={{
          background: "#f4f4f4",
          padding: "15px",
          borderRadius: "8px",
          marginBottom: "20px",
        }}
      >
        <h3>1. Add Travelers</h3>
        <form onSubmit={addParticipant}>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name (e.g., Alice)"
            required
          />
          <button type="submit" style={{ marginLeft: "10px" }}>
            Add Person
          </button>
        </form>
        <p>
          <strong>Current Group:</strong>{" "}
          {participants.join(", ") || "No one yet."}
        </p>
      </section>

      <section
        style={{
          background: "#eef8ff",
          padding: "15px",
          borderRadius: "8px",
          marginBottom: "20px",
        }}
      >
        <h3>2. Add an Expense</h3>
        <form
          onSubmit={addExpense}
          style={{ display: "flex", flexDirection: "column", gap: "10px" }}
        >
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was it? (e.g., Dinner)"
            required
          />
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount ($)"
            required
          />
          <select
            value={payer}
            onChange={(e) => setPayer(e.target.value)}
            required
          >
            <option value="" disabled>
              Who paid?
            </option>
            {participants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button type="submit" disabled={participants.length === 0}>
            Add Expense
          </button>
        </form>
      </section>

      <section
        style={{ background: "#eafff0", padding: "15px", borderRadius: "8px" }}
      >
        <h3>3. How to Settle Up</h3>
        {settlements.length === 0 ? (
          <p>Everyone is settled up! Zero balances.</p>
        ) : (
          <ul>
            {settlements.map((s, index) => (
              <li key={index} style={{ fontSize: "1.2em", margin: "10px 0" }}>
                <strong>{s.from}</strong> owes <strong>{s.to}</strong> $
                {s.amount}
              </li>
            ))}
          </ul>
        )}
      </section>

      <button onClick={clearData} style={{ marginTop: "20px", color: "red" }}>
        Clear All Trip Data
      </button>
    </div>
  );
}
