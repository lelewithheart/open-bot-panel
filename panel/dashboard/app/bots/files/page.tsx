"use client";

import { useEffect, useState } from "react";

export default function BotFilesPage() {
  // Use Next API proxy to avoid mixed content and auth middleware
  const API = `/api/bots`;

  const [bots, setBots] = useState<any[]>([]);
  const [botId, setBotId] = useState<string>("");
  const [path, setPath] = useState<string>(".");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");
  const [restarting, setRestarting] = useState(false);

  async function loadBots() {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/list`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setBots(data.bots || []);
  }

  async function restartBot() {
    if (!botId) return;
    setRestarting(true);
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/restart`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ botid: botId }),
    });
    setRestarting(false);
    if (!res.ok) alert("Error restarting");
  }

  async function loadDir(dir: string) {
    if (!botId) return;
    setLoading(true);
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/list?botid=${botId}&path=${encodeURIComponent(dir)}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setItems(data.items || []);
    setPath(dir);
    setLoading(false);
  }

  async function openFile(name: string) {
    const rel = path === "." ? name : `${path}/${name}`;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/get?botid=${botId}&path=${encodeURIComponent(rel)}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setSelectedFile(rel);
    setContent(data.content || "");
  }

  async function saveFile() {
    if (!selectedFile) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ botid: botId, path: selectedFile, content }),
    });
    if (res.ok) {
      alert("Saved");
      loadDir(path);
    } else {
      alert("Error saving");
    }
  }

  async function deleteEntry(name: string) {
    const rel = path === "." ? name : `${path}/${name}`;
    const ok = confirm(`Really delete: ${rel}?`);
    if (!ok) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ botid: botId, path: rel }),
    });
    if (res.ok) loadDir(path);
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !botId) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    form.append("botid", botId);
    form.append("path", path);
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    setUploading(false);
    if (res.ok) {
      loadDir(path);
      e.target.value = "";
    } else {
      alert("Upload failed");
    }
  }

  async function createFile() {
    if (!newFileName.trim()) return;
    const rel = path === "." ? newFileName : `${path}/${newFileName}`;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ botid: botId, path: rel, content: "" }),
    });
    if (res.ok) {
      setNewFileName("");
      loadDir(path);
    }
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;
    const rel = path === "." ? newFolderName : `${path}/${newFolderName}`;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/mkdir`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ botid: botId, path: rel }),
    });
    if (res.ok) {
      setNewFolderName("");
      loadDir(path);
    }
  }

  async function renameEntry() {
    if (!renameFrom.trim() || !renameTo.trim()) return;
    const fromRel = path === "." ? renameFrom : `${path}/${renameFrom}`;
    const toRel = path === "." ? renameTo : `${path}/${renameTo}`;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/rename`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ botid: botId, from: fromRel, to: toRel }),
    });
    if (res.ok) {
      setRenameFrom("");
      setRenameTo("");
      loadDir(path);
    }
  }

  async function downloadSelected() {
    if (!selectedFile || !botId) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API}/files/download?botid=${botId}&path=${encodeURIComponent(selectedFile)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) { alert("Download failed"); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.split('/').pop() || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  useEffect(() => { loadBots(); }, []);
  useEffect(() => { if (botId) loadDir("."); }, [botId]);

  return (
    <div className="p-8 space-y-6">
      <h1 className="text-2xl font-bold">Edit and manage bot files</h1>

      <div className="flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-sm">Select bot</label>
          <select className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full" onChange={(e) => setBotId(e.target.value)}>
            <option value="">Please select a bot…</option>
            {bots.map((b) => (
              <option key={b.botid} value={b.botid}>Bot {b.botid} ({b.status})</option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-sm">Path</label>
          <input className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded w-full" value={path} onChange={(e) => setPath(e.target.value)} />
        </div>
        <button onClick={() => loadDir(path)} className="bg-blue-600 text-white px-4 py-2 rounded">Load</button>
      </div>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-semibold mb-2">Entries</h2>
            <div className="flex flex-wrap gap-2 mb-3">
              <label className="bg-gray-200 dark:bg-neutral-800 px-3 py-2 rounded cursor-pointer border border-gray-300 dark:border-neutral-700">
                Upload file
                <input type="file" className="hidden" onChange={uploadFile} />
              </label>
              <span className="text-sm text-gray-600 dark:text-gray-400">{uploading ? "Uploading…" : ""}</span>
              <input className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded" placeholder="New file" value={newFileName} onChange={(e) => setNewFileName(e.target.value)} />
              <button className="bg-green-600 text-white px-3 py-2 rounded" onClick={createFile}>Create</button>
              <input className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded" placeholder="New folder" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
              <button className="bg-blue-600 text-white px-3 py-2 rounded" onClick={createFolder}>Create folder</button>
              <input className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded" placeholder="Rename from" value={renameFrom} onChange={(e) => setRenameFrom(e.target.value)} />
              <input className="border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 rounded" placeholder="to" value={renameTo} onChange={(e) => setRenameTo(e.target.value)} />
              <button className="bg-gray-800 text-white px-3 py-2 rounded" onClick={renameEntry}>Rename</button>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-neutral-700">
              {items.map((it) => (
                <li key={it.name} className="flex justify-between items-center py-2">
                  <button className="text-blue-700 dark:text-blue-400" onClick={() => (it.isDir ? loadDir(path === "." ? it.name : `${path}/${it.name}`) : openFile(it.name))}>
                    {it.isDir ? `📁 ${it.name}` : `📄 ${it.name}`}
                  </button>
                  <span className="text-sm text-gray-500 dark:text-gray-400">{it.size} B</span>
                  <button className="text-red-600" onClick={() => deleteEntry(it.name)}>Delete</button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-semibold mb-2">Editor</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{selectedFile || "No file selected"}</p>
            <textarea className="w-full h-80 border border-gray-300 dark:border-neutral-700 rounded p-2 font-mono bg-white dark:bg-neutral-900 text-gray-900 dark:text-gray-100" value={content} onChange={(e) => setContent(e.target.value)} />
            <div className="mt-2 flex gap-2">
              <button className="bg-gray-700 text-white px-3 py-2 rounded" onClick={downloadSelected}>Download</button>
              <button className="bg-green-600 text-white px-3 py-2 rounded" onClick={saveFile}>Save</button>
              <button className="bg-orange-600 text-white px-3 py-2 rounded" onClick={restartBot}>{restarting ? "Restart…" : "Restart Bot"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
