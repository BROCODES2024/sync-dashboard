"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { RefreshCcw, Save } from "lucide-react";

// REPLACE THIS WITH YOUR RAILWAY URL
const API_URL = "https://sheets-mysql-sync-production-7479.up.railway.app";

export default function Home() {
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingCell, setEditingCell] = useState<{
    id: number;
    col: string;
  } | null>(null);
  const [tempValue, setTempValue] = useState("");

  // Fetch data function
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/data`);
      if (res.data.length > 0) {
        setData(res.data);
        // Extract generic columns (filtering out internal system columns)
        const cols = Object.keys(res.data[0]).filter(
          (k) =>
            k !== "id" &&
            k !== "_sheet_row_id" &&
            k !== "updated_at" &&
            k !== "created_at",
        );
        setColumns(cols);
      }
    } catch (error) {
      console.error("Error fetching data", error);
    } finally {
      setLoading(false);
    }
  };

  // Initial Fetch & Auto-Poll every 2 seconds for "Real-Time" feel
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000); // Poll every 2s
    return () => clearInterval(interval);
  }, []);

  // Handle Cell Update
  const handleSave = async (id: number, col: string) => {
    try {
      // Optimistic Update (update UI immediately)
      const newData = [...data];
      const rowIndex = newData.findIndex((r) => r.id === id);
      if (rowIndex !== -1) {
        newData[rowIndex][col] = tempValue;
        setData(newData);
      }
      setEditingCell(null);

      // Send to Backend
      await axios.put(`${API_URL}/update`, {
        id,
        column: col,
        value: tempValue,
      });
    } catch (err) {
      console.error("Failed to update", err);
      fetchData(); // Revert on error
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">
            Live 2-Way Sync Dashboard
          </h1>
          <div className="flex items-center gap-2 text-sm text-green-600 bg-green-100 px-3 py-1 rounded-full">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            Live Connection
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Table Header */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-100 border-b border-gray-200">
                  <th className="p-4 font-semibold text-gray-600 text-sm w-16">
                    ID
                  </th>
                  {columns.map((col) => (
                    <th
                      key={col}
                      className="p-4 font-semibold text-gray-600 text-sm capitalize"
                    >
                      {col.replace(/_/g, " ")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="p-4 text-gray-500 text-sm">{row.id}</td>

                    {columns.map((col) => (
                      <td key={`${row.id}-${col}`} className="p-4">
                        {editingCell?.id === row.id &&
                        editingCell?.col === col ? (
                          <div className="flex items-center gap-2">
                            <input
                              autoFocus
                              className="border rounded px-2 py-1 text-sm w-full outline-blue-500"
                              value={tempValue}
                              onChange={(e) => setTempValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSave(row.id, col);
                                if (e.key === "Escape") setEditingCell(null);
                              }}
                            />
                            <button
                              onClick={() => handleSave(row.id, col)}
                              className="text-green-600 hover:text-green-700"
                            >
                              <Save size={16} />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => {
                              setEditingCell({ id: row.id, col });
                              setTempValue(row[col]);
                            }}
                            className="cursor-pointer hover:bg-blue-50 p-1 -m-1 rounded text-gray-800 text-sm"
                          >
                            {row[col] || (
                              <span className="text-gray-300 italic">
                                Empty
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.length === 0 && !loading && (
            <div className="p-12 text-center text-gray-400">
              No data found. Add rows in Google Sheets to start!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
