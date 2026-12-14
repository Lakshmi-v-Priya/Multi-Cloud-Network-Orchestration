
import { useEffect, useState } from "react";
import {
  LoaderCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";

import {
  getSavedIntents,
  deleteIntent,
} from "../../services/intentService";

const IntentList = () => {
  const [intents, setIntents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchIntents = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getSavedIntents();
      setIntents(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to fetch saved intents."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIntents();
  }, []);

  const handleDelete = async (intent) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete Intent #${intent.id} (${intent.workload})?\n\nIts associated Digital Twin models and simulation history will also be deleted. This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(intent.id);
      setError("");
      setSuccess("");

      await deleteIntent(intent.id);

      // Remove the deleted intent immediately from this page.
      setIntents((previous) =>
        previous.filter((item) => item.id !== intent.id)
      );

      // Notify other open modules in this browser tab.
      window.dispatchEvent(
        new CustomEvent("intent-deleted", {
          detail: { intentId: intent.id },
        })
      );

      // Notify other browser tabs.
      try {
        localStorage.setItem(
          "deleted-intent-event",
          JSON.stringify({
            intentId: intent.id,
            timestamp: Date.now(),
          })
        );
      } catch {
        // The deletion itself has already succeeded.
      }

      setSuccess(
        `Intent #${intent.id} and its associated Digital Twin records were deleted successfully.`
      );
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to delete the intent."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Saved Intents
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            View and manage your previously submitted cloud requirements.
          </p>
        </div>

        <button
          onClick={fetchIntents}
          disabled={loading || deletingId !== null}
          className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={16} />
          )}

          <span>
            {loading ? "Refreshing..." : "Refresh"}
          </span>
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white/80 py-20 text-slate-600">
          <LoaderCircle
            className="mr-2 animate-spin text-blue-600"
            size={20}
          />
          Loading saved intents...
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && intents.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            No intents saved yet
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Submit your first cloud requirement to see it here.
          </p>
        </div>
      )}

      {/* Intents Table */}
      {!loading && intents.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100">
              <tr>
                {[
                  "ID",
                  "Workload",
                  "Region",
                  "Users",
                  "Budget",
                  "Providers",
                  "Created",
                  "Action",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 bg-white">
              {intents.map((intent) => (
                <tr
                  key={intent.id}
                  className="transition-colors hover:bg-blue-50"
                >
                  <td className="px-4 py-3 font-medium text-slate-700">
                    #{intent.id}
                  </td>

                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {intent.workload}
                  </td>

                  <td className="px-4 py-3 text-slate-700">
                    {intent.region}
                  </td>

                  <td className="px-4 py-3 text-slate-700">
                    {intent.users.toLocaleString()}
                  </td>

                  <td className="px-4 py-3 text-slate-700">
                    {intent.currency} {intent.budget.toLocaleString()}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {intent.providers.map((provider) => (
                        <span
                          key={provider}
                          className="rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800"
                        >
                          {provider}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {new Date(intent.created_at).toLocaleString()}
                  </td>

                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleDelete(intent)}
                      disabled={deletingId !== null}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === intent.id ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}

                      {deletingId === intent.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default IntentList;
