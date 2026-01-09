"use client";

import { useEffect, useState } from "react";

export default function BotsPage() {
  // Use Next API proxy to avoid mixed content and auth middleware
  const API = `/api/bots`;

  const [bots, setBots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [entitlements, setEntitlements] = useState({});

  const [logs, setLogs] = useState("");
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [newBotName, setNewBotName] = useState("");
  const [creating, setCreating] = useState(false);
  const [newBotPlan, setNewBotPlan] = useState("nano");
  const [newBotTier, setNewBotTier] = useState("standard");

  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [uploadBotId, setUploadBotId] = useState(null);

  const [renamingBotId, setRenamingBotId] = useState(null);
  const [newName, setNewName] = useState("");

  // -----------------------------------------------------
  // Load bots
  // -----------------------------------------------------
  async function loadBots() {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/list`, {
        cache: "no-store",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setBots(data.bots || []);
    } catch (e) {
      console.error(e);
      setBots([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBots();
    (async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`/api/billing/summary`, { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        setEntitlements(data.entitlements || {});
      } catch {}
    })();
  }, []);

  // -----------------------------------------------------
  // Create bot
  // -----------------------------------------------------
  async function createBot() {
    if (!newBotName.trim()) {
      alert("Please enter a bot name");
      return;
    }

    setCreating(true);

    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newBotName,
        planType: newBotPlan,
        tier: newBotTier,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Error: " + data.error);
    } else {
      alert(`Bot created: ID ${data.botid}`);
      setNewBotName("");
      loadBots();
    }

    setCreating(false);
  }

  // -----------------------------------------------------
  // Rename bot
  // -----------------------------------------------------
  async function renameBot(botid) {
    if (!newName.trim()) return;
    const token = localStorage.getItem("token");
    await fetch(`${API}/rename`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ botid, newName }),
    });
    setRenamingBotId(null);
    setNewName("");
    loadBots();
  }

  // -----------------------------------------------------
  // Upgrade bot
  // -----------------------------------------------------
  async function upgradeBot(botid, newPlan) {
    const token = localStorage.getItem("token");
    // Preserve current tier when upgrading plan
    const current = bots.find((b) => b.botid === botid);
    const newTier = current?.tier || "standard";
    await fetch(`${API}/upgrade`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ botid, newPlanType: newPlan, newTier }),
    });
    loadBots();
  }

  // -----------------------------------------------------
  // Delete bot
  // -----------------------------------------------------
  async function deleteBot(botid) {
    if (!confirm("Really delete bot?")) return;
    const token = localStorage.getItem("token");
    await fetch(`${API}/delete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ botid }),
    });
    loadBots();
  }

  // -----------------------------------------------------
  // Start bot
  // -----------------------------------------------------
  async function startBot(botid) {
    const token = localStorage.getItem("token");
    await fetch(`${API}/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ botid }),
    });
    loadBots();
  }

  // -----------------------------------------------------
  // Stop bot
  async function stopBot(botid) {
    const token = localStorage.getItem("token");
    await fetch(`${API}/stop`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ botid }),
    });
    loadBots();
  }

  // -----------------------------------------------------
  // Fetch logs
  // -----------------------------------------------------
  async function getLogs(botid) {
    setLoadingLogs(true);

    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ botid }),
    });

    const data = await res.json();
    setLogs(data.logs || "No logs available");

    setLoadingLogs(false);
  }

  // -----------------------------------------------------
  // Upload
  // -----------------------------------------------------
  async function uploadBot(e) {
    e.preventDefault();

    if (!file || !uploadBotId) {
      alert("Please select a file and a bot");
      return;
    }

    setUploading(true);

    const form = new FormData();
    form.append("file", file);
    form.append("botid", uploadBotId);
    form.append("plan", "nano");

    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Error: " + data.error);
    } else {
      alert("Upload successful!");
    }

    setUploading(false);
  }

  // -----------------------------------------------------
  // UI
  // -----------------------------------------------------
  return (
    <div className="p-8 space-y-10">
      <h1 className="text-3xl font-bold">Manage and monitor your bots</h1>

      {/* Quota usage */}
      <div className="p-4 rounded-lg space-y-2 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700">
        <h2 className="text-xl font-semibold">Quota Usage</h2>
        {Object.keys(entitlements).length === 0 ? (
          <p>No entitlements. Purchase subscriptions in Billing.</p>
        ) : (
          <ul className="list-disc pl-6">
            {Object.entries(entitlements).map(([p, tiers]) => {
              const t = tiers || { standard: 0, premium: 0 };
              const usedStd = bots.filter((b) => (b.plan || 'nano') === p && (b.tier || 'standard') === 'standard').length;
              const usedPrem = bots.filter((b) => (b.plan || 'nano') === p && (b.tier || 'standard') === 'premium').length;
              return (
                <li key={p}>{p}: standard {usedStd}/{t.standard || 0}, premium {usedPrem}/{t.premium || 0}</li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Create bot */}
      <div className="p-4 rounded-lg space-y-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700">
        <h2 className="text-xl font-semibold">Create a new bot</h2>

        <input
          type="text"
          placeholder="Bot name"
          value={newBotName}
          onChange={(e) => setNewBotName(e.target.value)}
          className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full"
        />

        <div className="grid grid-cols-2 gap-3">
          <select
            value={newBotPlan}
            onChange={(e) => setNewBotPlan(e.target.value)}
            className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full"
          >
            <option value="nano">Nano</option>
            <option value="basic">Basic</option>
            <option value="pro">Pro</option>
          </select>
          <select
            value={newBotTier}
            onChange={(e) => setNewBotTier(e.target.value)}
            className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full"
          >
            <option value="standard">Standard (shared)</option>
            <option value="premium">Premium (guaranteed)</option>
          </select>
        </div>

        <button
          onClick={createBot}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {creating ? "Creating..." : "Create bot"}
        </button>
      </div>

      {/* Bot list */}
      {loading ? (
        <p>Loading bots…</p>
      ) : bots.length === 0 ? (
        <p>No bots yet</p>
      ) : (
        <div className="space-y-6">
          {bots.map((bot) => (
            <div
              key={bot.botid}
              className="border border-gray-200 dark:border-neutral-700 p-4 rounded-lg bg-white dark:bg-neutral-800 flex justify-between items-center"
            >
              <div>
                <h2 className="text-xl font-semibold">Bot {bot.botid}</h2>
                <p className="text-sm text-gray-600">Plan: {bot.plan || "nano"} • Tier: {bot.tier || "standard"}</p>
                <p
                  className={`font-bold ${
                    bot.status === "running"
                      ? "text-green-600"
                      : bot.status === "exited"
                      ? "text-red-600"
                      : "text-gray-600"
                  }`}
                >
                  Status: {bot.status}
                </p>
                {renamingBotId === bot.botid && (
                  <div className="mt-2">
                    <input
                      type="text"
                      placeholder="Neuer Name"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="border p-1 mr-2"
                    />
                    <button onClick={() => renameBot(bot.botid)} className="bg-blue-600 text-white px-2 py-1 rounded">Save</button>
                    <button onClick={() => setRenamingBotId(null)} className="ml-2 bg-gray-600 text-white px-2 py-1 rounded">Cancel</button>
                  </div>
                )}
              </div>

              <div className="space-x-3">
                <button
                  onClick={() => startBot(bot.botid)}
                  className="bg-green-600 text-white px-4 py-2 rounded"
                >
                  Start
                </button>

                <button
                  onClick={() => stopBot(bot.botid)}
                  className="bg-red-600 text-white px-4 py-2 rounded"
                >
                  Stop
                </button>

                <button
                  onClick={() => getLogs(bot.botid)}
                  className="bg-gray-700 text-white px-4 py-2 rounded"
                >
                  Logs
                </button>

                <button
                  onClick={() => setRenamingBotId(bot.botid)}
                  className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                  Rename
                </button>

                <select
                  onChange={(e) => upgradeBot(bot.botid, e.target.value)}
                  className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-gray-900 dark:text-gray-100 px-2 py-2 rounded"
                >
                  <option>Upgrade</option>
                  <option value="nano">Nano</option>
                  <option value="basic">Basic</option>
                  <option value="pro">Pro</option>
                </select>

                <button
                  onClick={() => deleteBot(bot.botid)}
                  className="bg-red-800 text-white px-4 py-2 rounded"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload */}
      <div className="p-4 rounded-lg space-y-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700">
        <h2 className="text-xl font-semibold">Upload bot</h2>

        <select
          className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full"
          onChange={(e) => setUploadBotId(e.target.value)}
        >
          <option value="">Select bot…</option>
          {bots.map((bot) => (
            <option key={bot.botid} value={bot.botid}>
              Bot {bot.botid}
            </option>
          ))}
        </select>

        <input
          type="file"
          accept=".zip"
          onChange={(e) => setFile(e.target.files[0])}
          className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full"
        />

        <button
          onClick={uploadBot}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {uploading ? "Uploading..." : "Start upload"}
        </button>
      </div>

      {/* Logs */}
      <div className="bg-black text-green-400 p-4 rounded-lg h-72 overflow-auto shadow-inner">
        {loadingLogs ? "Loading logs..." : logs || "No logs loaded yet"}
      </div>
    </div>
  );
}
