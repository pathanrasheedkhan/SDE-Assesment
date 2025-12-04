/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/static-components */
import React, { useEffect, useState } from "react";
import axios from "axios";
import VoiceButton from "./Components/VoiceButton.jsx";
import { parseVoice } from "./Utils/voiceParser.js";

const API = "http://localhost:5000/todo";

export default function App() {
  const [todos, setTodos] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Pending parsed task + modal
  const [pendingTask, setPendingTask] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Fetch todos
  const fetchTodos = async () => {
    try {
      const res = await axios.get(`${API}/all`);
      setTodos(res.data);
    } catch (err) {
      console.error("Failed to fetch todos:", err);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  // Update status
  const updateStatus = async (id, status) => {
    try {
      await axios.put(`${API}/update/${id}`, { status });
      fetchTodos();
    } catch (err) {
      console.error("Failed to update task:", err);
    }
  };

  // Delete with confirmation
  const deleteTask = async (id) => {
    const task = todos.find(t => t._id === id);
    const confirmMessage = task 
      ? `Are you sure you want to delete "${task.title}"?`
      : "Are you sure you want to delete this task?";
    
    if (window.confirm(confirmMessage)) {
      try {
        await axios.delete(`${API}/delete/${id}`);
        fetchTodos();
      } catch (err) {
        console.error("Failed to delete task:", err);
      }
    }
  };

  // Group by status
  const todo = todos.filter((t) => t.status === "todo");
  const inProgress = todos.filter((t) => t.status === "in-progress");
  const done = todos.filter((t) => t.status === "done");

  // Priority filter
  const filterByPriority = (list) => {
    if (priorityFilter === "all") return list;
    return list.filter((item) => item.priority === priorityFilter);
  };

  const filteredTodo = filterByPriority(todo);
  const filteredInProgress = filterByPriority(inProgress);
  const filteredDone = filterByPriority(done);

  const priorityColor = {
    low: "bg-green-200 text-green-700",
    medium: "bg-yellow-200 text-yellow-700",
    high: "bg-red-200 text-red-700",
    critical: "bg-red-600 text-white",
  };

  // Kanban column component
  const Column = ({ title, items, actions }) => (
    <div className="bg-linear-to-br from-gray-50 to-gray-100 rounded-2xl shadow-lg border border-gray-200 flex flex-col h-[500px] lg:h-[600px]">
      {/* Fixed Header */}
      <div className="p-4 md:p-6 shrink-0">
        <h2 className="text-lg md:text-xl font-bold text-gray-800 border-b-2 border-gray-300 pb-2">
          {title}
          <span className="ml-2 text-sm font-normal text-gray-500">({items.length})</span>
        </h2>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 pb-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-8">No tasks yet</p>
        ) : (
          items.map((item) => (
            <div
              key={item._id}
              className="bg-white p-4 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-200"
            >
              <h3 className="font-bold text-base md:text-lg text-gray-800">{item.title}</h3>
              <p className="text-sm text-gray-600 mt-2 leading-relaxed">{item.description}</p>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mt-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold w-fit ${
                    priorityColor[item.priority] || "bg-gray-200 text-gray-700"
                  }`}
                >
                  {item.priority?.toUpperCase() || "LOW"}
                </span>

                <span className="text-xs text-gray-500">
                  {item.dueDate
                    ? new Date(item.dueDate).toLocaleDateString()
                    : "No due date"}
                </span>
              </div>

              <div className="flex gap-2 mt-4 flex-wrap">{actions(item)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // Handle parsed voice → show modal
  const handleParsedTask = (speechText) => {
    const parsed = parseVoice(speechText);

    // Convert Date object to string BEFORE rendering
    const safeTask = {
      ...parsed,
      dueDate: parsed.dueDate ? new Date(parsed.dueDate).toISOString() : null,
    };

    setPendingTask(safeTask);
    setShowModal(true);
  };

  // Save task after confirmation
  const savePendingTask = async () => {
    try {
      const normalized = {
        ...pendingTask,
        dueDate: pendingTask.dueDate
          ? new Date(pendingTask.dueDate).toISOString()
          : null,
      };

      await axios.post(`${API}/create`, normalized);

      setShowModal(false);
      setPendingTask(null);
      fetchTodos();
    } catch (err) {
      console.error("Failed to add task:", err);
    }
  };

  // Modal
  const Modal = () => {
    if (!showModal || !pendingTask) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl">
          <h2 className="text-xl md:text-2xl font-bold mb-4 text-gray-800">Confirm Task</h2>

          <div className="space-y-3 text-sm md:text-base">
            <p><b className="text-gray-700">Title:</b> <span className="text-gray-600">{pendingTask.title}</span></p>
            <p><b className="text-gray-700">Description:</b> <span className="text-gray-600">{pendingTask.description}</span></p>
            <p><b className="text-gray-700">Priority:</b> <span className="text-gray-600">{pendingTask.priority}</span></p>
            <p>
              <b className="text-gray-700">Due Date:</b>{" "}
              <span className="text-gray-600">
                {pendingTask.dueDate
                  ? new Date(pendingTask.dueDate).toLocaleString()
                  : "No due date"}
              </span>
            </p>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg transition-colors font-medium"
            >
              Cancel
            </button>

            <button
              onClick={savePendingTask}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <Modal />

      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-bold text-center mb-8 text-gray-800 drop-shadow-sm">
          📋 Kanban Todo Board
        </h1>

        {/* Priority Filter & Voice Input */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
          <VoiceButton onVoice={handleParsedTask} />
          
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="border-2 border-gray-300 px-4 py-2 rounded-lg cursor-pointer bg-white hover:border-blue-400 transition-colors w-full sm:w-auto"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Kanban Board - Responsive Layout */}
        {/* Mobile: 1st row Todo full width, 2nd row In Progress & Done side by side */}
        {/* Desktop: All 3 columns in one row */}
        <div className="space-y-6 lg:space-y-0">
          {/* Mobile Layout */}
          <div className="lg:hidden space-y-6">
            {/* Row 1: Todo - Full Width */}
            <Column
              title="📝 Todo"
              items={filteredTodo}
              actions={(item) => (
                <>
                  <button
                    onClick={() => updateStatus(item._id, "in-progress")}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    → In Progress
                  </button>
                </>
              )}
            />

            {/* Row 2: In Progress & Done - Side by Side */}
            <div className="grid grid-cols-2 gap-4">
              <Column
                title="⚙️ In Progress"
                items={filteredInProgress}
                actions={(item) => (
                  <>
                    <button
                      onClick={() => updateStatus(item._id, "done")}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      ✓ Done
                    </button>

                    <button
                      onClick={() => deleteTask(item._id)}
                      className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      🗑️
                    </button>
                  </>
                )}
              />

              <Column
                title="✅ Done"
                items={filteredDone}
                actions={(item) => (
                  <>
                    <button
                      onClick={() => updateStatus(item._id, "todo")}
                      className="bg-gray-700 hover:bg-gray-800 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      ↺ Reset
                    </button>
                  </>
                )}
              />
            </div>
          </div>

          {/* Desktop Layout: 3 Columns in One Row */}
          <div className="hidden lg:grid lg:grid-cols-3 lg:gap-6">
            <Column
              title="📝 Todo"
              items={filteredTodo}
              actions={(item) => (
                <>
                  <button
                    onClick={() => updateStatus(item._id, "in-progress")}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    → In Progress
                  </button>
                </>
              )}
            />

            <Column
              title="⚙️ In Progress"
              items={filteredInProgress}
              actions={(item) => (
                <>
                  <button
                    onClick={() => updateStatus(item._id, "done")}
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    ✓ Mark Done
                  </button>

                  <button
                    onClick={() => deleteTask(item._id)}
                    className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    🗑️ Delete
                  </button>
                </>
              )}
            />

            <Column
              title="✅ Done"
              items={filteredDone}
              actions={(item) => (
                <>
                  <button
                    onClick={() => updateStatus(item._id, "todo")}
                    className="bg-gray-700 hover:bg-gray-800 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    ↺ Reset to Todo
                  </button>
                </>
              )}
            />
          </div>
        </div>
      </div>
    </div>
  );
}