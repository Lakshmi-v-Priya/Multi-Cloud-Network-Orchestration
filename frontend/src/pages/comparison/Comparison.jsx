
import { useEffect, useState } from "react";
import { getSavedIntents } from "../../services/intentService";
import { getCloudComparison } from "../../services/comparisonService";

function Comparison() {
  const [intents, setIntents] = useState([]);
  const [selectedIntentId, setSelectedIntentId] = useState("");
  const [comparison, setComparison] = useState(null);

  const [loadingIntents, setLoadingIntents] = useState(true);
  const [loadingComparison, setLoadingComparison] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    const fetchIntents = async () => {
      try {
        setLoadingIntents(true);
        const data = await getSavedIntents();
        setIntents(data);
      } catch (err) {
        setError("Unable to load saved intents.");
      } finally {
        setLoadingIntents(false);
      }
    };

    fetchIntents();
  }, []);

  const handleCompare = async () => {
    if (!selectedIntentId) {
      setError("Please select an intent first.");
      return;
    }

    try {
      setError("");
      setComparison(null);
      setLoadingComparison(true);

      const data = await getCloudComparison(selectedIntentId);
      setComparison(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Failed to compare cloud providers."
      );
    } finally {
      setLoadingComparison(false);
    }
  };

  const formatCost = (value, currency = "USD") => {
    if (value === null || value === undefined) {
      return "Unavailable";
    }

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const getPricingLabel = (cloud) => {
    if (cloud.provider === "AWS") {
      return "AWS On-Demand List Price";
    }

    return "Demonstration Estimate";
  };

  const getPricingDescription = (cloud) => {
    if (cloud.provider === "AWS") {
      return "Based on AWS published On-Demand pricing. The displayed amount covers compute only.";
    }

    return "Illustrative demo pricing calculated internally. This is not an official cloud-provider quote.";
  };

  const getProviderStyle = (provider) => {
    switch (provider) {
      case "AWS":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "Azure":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "GCP":
        return "bg-green-50 text-green-700 border-green-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getCostRow = (label, value, currency) => (
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 py-2 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800">
        {formatCost(value, currency)}
      </span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Multi-Cloud Comparison
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Compare infrastructure configurations and estimated costs across
          AWS, Azure, and Google Cloud.
        </p>
      </div>

      {/* Intent Selection */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800">
          Select Infrastructure Intent
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Choose a previously saved intent to compare its infrastructure
          requirements across cloud providers.
        </p>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row">
          <select
            value={selectedIntentId}
            onChange={(e) => {
              setSelectedIntentId(e.target.value);
              setComparison(null);
              setError("");
            }}
            disabled={loadingIntents}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">
              {loadingIntents
                ? "Loading saved intents..."
                : "Select a saved intent"}
            </option>

            {intents.map((intent) => (
              <option key={intent.id} value={intent.id}>
                #{intent.id} — {intent.workload} ({intent.users} users)
              </option>
            ))}
          </select>

          <button
            onClick={handleCompare}
            disabled={
              !selectedIntentId ||
              loadingComparison ||
              loadingIntents
            }
            className="whitespace-nowrap rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingComparison ? "Comparing..." : "Compare Clouds"}
          </button>
        </div>

        {!loadingIntents && intents.length === 0 && (
          <p className="mt-3 text-sm text-amber-600">
            No saved intents found. Create an intent first.
          </p>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading */}
      {loadingComparison && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="text-gray-600">
            Comparing AWS, Azure, and GCP configurations...
          </p>
        </div>
      )}

      {/* Comparison Results */}
      {comparison && (
        <div className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Comparison Results
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Intent #{comparison.intent_id} · {comparison.workload}
            </p>
          </div>

          {/* Provider Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {comparison.comparison_results.map((cloud) => (
              <div
                key={cloud.provider}
                className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                {/* Provider Heading */}
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-gray-900">
                    {cloud.provider}
                  </h3>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${getProviderStyle(
                      cloud.provider
                    )}`}
                  >
                    {cloud.provider === "AWS"
                      ? "Live list pricing"
                      : "Demo pricing"}
                  </span>
                </div>

                {/* Monthly Cost */}
                <div className="mt-5 rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Estimated Monthly Cost
                  </p>

                  <p className="mt-2 text-3xl font-bold text-gray-900">
                    {formatCost(
                      cloud.estimated_monthly_cost,
                      cloud.currency
                    )}
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    {getPricingLabel(cloud)}
                  </p>
                </div>

                {/* Infrastructure Details */}
                <div className="mt-5">
                  <h4 className="mb-2 text-sm font-semibold text-gray-800">
                    Infrastructure Details
                  </h4>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-3 border-b border-gray-100 pb-2">
                      <span className="text-gray-500">Instance</span>
                      <span className="text-right font-medium text-gray-800">
                        {cloud.instance_type}
                      </span>
                    </div>

                    <div className="flex justify-between border-b border-gray-100 pb-2">
                      <span className="text-gray-500">vCPU</span>
                      <span className="font-medium text-gray-800">
                        {cloud.vcpu}
                      </span>
                    </div>

                    <div className="flex justify-between border-b border-gray-100 pb-2">
                      <span className="text-gray-500">RAM</span>
                      <span className="font-medium text-gray-800">
                        {cloud.ram_gb} GB
                      </span>
                    </div>

                    <div className="flex justify-between gap-3 border-b border-gray-100 pb-2">
                      <span className="text-gray-500">Storage</span>
                      <span className="text-right font-medium text-gray-800">
                        {cloud.storage_type}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3 border-b border-gray-100 pb-2">
                      <span className="text-gray-500">Region</span>
                      <span className="text-right font-medium text-gray-800">
                        {cloud.region || "Not specified"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pricing Breakdown */}
                <div className="mt-5">
                  <h4 className="mb-2 text-sm font-semibold text-gray-800">
                    Monthly Cost Breakdown
                  </h4>

                  <div className="rounded-lg border border-gray-200 px-3">
                    {getCostRow(
                      "Compute Cost",
                      cloud.compute_cost,
                      cloud.currency
                    )}

                    {getCostRow(
                      "Storage Cost",
                      cloud.storage_cost,
                      cloud.currency
                    )}

                    {getCostRow(
                      "Network Cost",
                      cloud.network_cost,
                      cloud.currency
                    )}

                    <div className="flex items-center justify-between gap-3 py-3">
                      <span className="text-sm font-semibold text-gray-800">
                        Total
                      </span>

                      <span className="text-sm font-bold text-blue-700">
                        {formatCost(
                          cloud.estimated_monthly_cost,
                          cloud.currency
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pricing Information */}
                <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <p className="text-xs font-semibold text-gray-700">
                    Pricing Information
                  </p>

                  <p className="mt-2 text-xs text-gray-600">
                    Source: {cloud.pricing_source || "Not specified"}
                  </p>

                  <p className="mt-1 text-xs text-gray-600">
                    Model: {cloud.pricing_model || "Not specified"}
                  </p>

                  <p className="mt-2 text-xs leading-5 text-gray-600">
                    {getPricingDescription(cloud)}
                  </p>
                </div>

                {/* Notes */}
                <div className="mt-3 rounded-lg bg-blue-50 p-3">
                  <p className="text-xs font-semibold text-blue-800">
                    Notes
                  </p>

                  <p className="mt-1 text-xs leading-5 text-blue-700">
                    {cloud.notes}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Disclaimer */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <h4 className="text-sm font-semibold text-amber-800">
              Pricing Disclaimer
            </h4>

            <p className="mt-1 text-xs leading-5 text-amber-700">
              AWS uses its published On-Demand compute list price.
              Azure and GCP use illustrative demonstration rates, not
              official provider prices. AWS storage and network costs are
              excluded from its displayed compute price, so the provider
              totals are not directly comparable. Actual costs may vary
              based on region, usage, discounts, taxes and configuration.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Comparison;
