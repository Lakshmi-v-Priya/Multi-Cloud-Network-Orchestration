
import { useEffect, useState } from "react";
import { getSavedIntents } from "../../services/intentService";
import { LoaderCircle, RefreshCw } from "lucide-react";

const IntentList = () => {
  const [intents, setIntents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        {/* Refresh Button */}
        <button
          onClick={fetchIntents}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg
            bg-slate-800 px-4 py-2 text-sm font-semibold
            text-white shadow-md transition-all
            hover:bg-blue-700
            disabled:cursor-not-allowed disabled:opacity-100
            disabled:bg-slate-700"
        >
          {loading ? (
            <LoaderCircle size={16} className="animate-spin text-white" />
          ) : (
            <RefreshCw size={16} className="text-white" />
          )}

          <span className="text-white">
            {loading ? "Refreshing..." : "Refresh"}
          </span>
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center rounded-xl
          border border-slate-200 bg-white/80 py-20 text-slate-600">
          <LoaderCircle
            className="mr-2 animate-spin text-blue-600"
            size={20}
          />
          Loading saved intents...
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-lg border border-red-200
          bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && intents.length === 0 && (
        <div className="rounded-xl border border-slate-200
          bg-white p-10 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            No intents saved yet
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Submit your first cloud requirement to see it here.
          </p>
        </div>
      )}

      {/* Intents Table */}
      {!loading && !error && intents.length > 0 && (
        <div className="overflow-x-auto rounded-xl
          border border-slate-300 bg-white shadow-sm">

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
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-3
                      font-semibold text-slate-800"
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
                          className="rounded-md bg-blue-100
                            px-2 py-1 text-xs font-medium text-blue-800"
                        >
                          {provider}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {new Date(intent.created_at).toLocaleString()}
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
