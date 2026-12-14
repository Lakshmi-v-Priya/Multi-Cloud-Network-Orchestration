
import { useEffect, useState } from "react";

import {
  Boxes,
  Cpu,
  HardDrive,
  Network,
  RefreshCw,
  Server,
  Play,
  Activity,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Users,
  Database,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { getSavedIntents } from "../../services/intentService";

import {
  generateDigitalTwin,
  getMyDigitalTwins,
  runDigitalTwinSimulation,
} from "../../services/digitalTwinService";


function ResourceCard({ icon: Icon, title, value, description }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
          <Icon size={22} />
        </div>

        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500">{description}</p>
    </div>
  );
}


function ResultCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>
        <Icon size={19} className="text-indigo-600" />
      </div>

      <p className="mt-3 text-2xl font-bold text-gray-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
    </div>
  );
}


function UtilizationBar({ label, value }) {
  const safeValue = Math.max(0, Number(value) || 0);
  const barWidth = Math.min(safeValue, 100);

  const barColor =
    safeValue >= 100
      ? "bg-red-500"
      : safeValue >= 80
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-gray-700">
          {label}
        </span>

        <span className="text-sm font-bold text-gray-900">
          {safeValue.toFixed(2)}%
        </span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      {safeValue > 100 && (
        <p className="text-xs text-red-600">
          Estimated demand exceeds available capacity.
        </p>
      )}
    </div>
  );
}


function DigitalTwin() {
  const [intents, setIntents] = useState([]);
  const [twins, setTwins] = useState([]);

  const [selectedIntentId, setSelectedIntentId] = useState("");
  const [selectedTwin, setSelectedTwin] = useState(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [simulating, setSimulating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [simulationInputs, setSimulationInputs] = useState({
    simulated_users: 50000,
    requests_per_second: 1000,
    data_transfer_gb: 100,
    workload_intensity: "high",
  });

  const [simulationResult, setSimulationResult] = useState(null);
  const [simulationHistory, setSimulationHistory] = useState([]);

  const loadPageData = async () => {
    try {
      setLoading(true);
      setError("");

      const [intentData, twinData] = await Promise.all([
        getSavedIntents(),
        getMyDigitalTwins(),
      ]);

      setIntents(intentData);
      setTwins(twinData);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load Digital Twin data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPageData();
  }, []);

  const handleGenerate = async () => {
    if (!selectedIntentId) {
      setError("Please select an infrastructure intent.");
      return;
    }

    try {
      setGenerating(true);
      setError("");
      setSuccess("");
      setSimulationResult(null);

      const twin = await generateDigitalTwin(selectedIntentId);

      setSelectedTwin(twin);
      setTwins((previous) => [twin, ...previous]);

      setSuccess(
        "Virtual infrastructure model generated successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to generate Digital Twin."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSimulationInput = (event) => {
    const { name, value } = event.target;

    setSimulationInputs((previous) => ({
      ...previous,
      [name]:
        name === "workload_intensity"
          ? value
          : Number(value),
    }));
  };

  const handleRunSimulation = async () => {
    if (!selectedTwin) {
      setError("Please generate or select a Digital Twin first.");
      return;
    }

    if (
      simulationInputs.simulated_users <= 0 ||
      simulationInputs.requests_per_second <= 0 ||
      simulationInputs.data_transfer_gb < 0
    ) {
      setError("Please enter valid simulation values.");
      return;
    }

    try {
      setSimulating(true);
      setError("");
      setSuccess("");

      const response = await runDigitalTwinSimulation(
        selectedTwin.id,
        simulationInputs
      );

      setSimulationResult(response);

      setSimulationHistory((previous) => [
        {
          simulationId: response.simulation_id,
          twinId: response.digital_twin_id,
          createdAt: response.created_at,
          result: response.results,
        },
        ...previous,
      ]);

      setSuccess("Simulation completed and saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to run infrastructure simulation."
      );
    } finally {
      setSimulating(false);
    }
  };

  const model = selectedTwin?.model_data;
  const resources = model?.virtual_resources;
  const providers = model?.providers || [];

  const results = simulationResult?.results;
  const metrics = results?.simulation_results;

  const utilizationData = metrics
    ? [
        {
          name: "CPU",
          utilization: metrics.estimated_cpu_utilization,
        },
        {
          name: "Memory",
          utilization: metrics.estimated_memory_utilization,
        },
      ]
    : [];

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700">
            <Boxes size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Cloud Digital Twin
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Model, simulate and evaluate your cloud infrastructure
              before deployment.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadPageData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>


      {/* INTRODUCTION */}

      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5">
        <h2 className="font-semibold text-indigo-900">
          Virtual Infrastructure Simulation Environment
        </h2>

        <p className="mt-2 text-sm leading-6 text-indigo-800">
          Generate a virtual representation of your saved cloud
          infrastructure. Change workload conditions and evaluate
          estimated resource utilization, network traffic and costs
          before making deployment decisions.
        </p>
      </div>


      {/* ERROR AND SUCCESS */}

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={19} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}


      {/* CREATE DIGITAL TWIN */}

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          Create Digital Twin
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Select a saved infrastructure intent to generate its
          virtual representation.
        </p>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row">
          <select
            value={selectedIntentId}
            onChange={(event) => {
              setSelectedIntentId(event.target.value);
              setError("");
              setSuccess("");
            }}
            disabled={loading || generating}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">
              Select a saved infrastructure intent
            </option>

            {intents.map((intent) => (
              <option key={intent.id} value={intent.id}>
                #{intent.id} — {intent.workload} ({intent.users} users)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!selectedIntentId || generating || loading}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Boxes size={18} />
            {generating ? "Generating..." : "Generate Digital Twin"}
          </button>
        </div>

        {!loading && intents.length === 0 && (
          <p className="mt-3 text-sm text-amber-600">
            No saved intents found. Create an infrastructure intent first.
          </p>
        )}
      </div>


      {/* LOADING */}

      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
          Loading Digital Twin workspace...
        </div>
      )}


      {/* SELECTED DIGITAL TWIN */}

      {selectedTwin && model && resources && (
        <div className="space-y-6">

          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {selectedTwin.name}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Digital Twin #{selectedTwin.id} · Intent #{selectedTwin.intent_id}
              </p>
            </div>

            <span className="w-fit rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
              Virtual Model Created
            </span>
          </div>


          {/* CURRENT INFRASTRUCTURE */}

          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Current Infrastructure
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ResourceCard
                icon={Cpu}
                title="Virtual CPU"
                value={`${resources.compute.vcpu} cores`}
                description="Requested processing capacity"
              />

              <ResourceCard
                icon={Server}
                title="Virtual RAM"
                value={`${resources.compute.ram_gb} GB`}
                description="Requested memory capacity"
              />

              <ResourceCard
                icon={HardDrive}
                title="Storage"
                value={`${resources.storage.capacity_gb} GB`}
                description="Virtual storage capacity"
              />

              <ResourceCard
                icon={Network}
                title="Cloud Providers"
                value={providers.length}
                description="Selected cloud configurations"
              />
            </div>
          </section>


          {/* PROVIDER MODELS */}

          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900">
              Virtual Cloud Infrastructure
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {providers.map((provider) => (
                <div
                  key={provider.provider}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <h4 className="font-bold capitalize text-gray-900">
                    {provider.provider}
                  </h4>

                  <p className="mt-1 text-xs text-gray-500">
                    Region: {provider.region || "Not specified"}
                  </p>

                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">CPU</span>
                      <span className="font-medium">
                        {provider.compute.vcpu} cores
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-gray-500">RAM</span>
                      <span className="font-medium">
                        {provider.compute.ram_gb} GB
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-gray-500">Storage</span>
                      <span className="font-medium">
                        {provider.storage.capacity_gb} GB
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-gray-500">Network</span>
                      <span className="font-medium">
                        Not simulated yet
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>


          {/* SIMULATION CONTROLS */}

          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
                <Activity size={22} />
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Workload Simulation
                </h3>

                <p className="text-sm text-gray-500">
                  Modify the workload to evaluate your infrastructure.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <Users size={15} className="mr-2 inline" />
                  Number of simulated users
                </label>

                <input
                  type="number"
                  name="simulated_users"
                  min="1"
                  value={simulationInputs.simulated_users}
                  onChange={handleSimulationInput}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <Activity size={15} className="mr-2 inline" />
                  Expected requests per second
                </label>

                <input
                  type="number"
                  name="requests_per_second"
                  min="1"
                  value={simulationInputs.requests_per_second}
                  onChange={handleSimulationInput}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <Database size={15} className="mr-2 inline" />
                  Monthly data transfer (GB)
                </label>

                <input
                  type="number"
                  name="data_transfer_gb"
                  min="0"
                  value={simulationInputs.data_transfer_gb}
                  onChange={handleSimulationInput}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Workload intensity
                </label>

                <select
                  name="workload_intensity"
                  value={simulationInputs.workload_intensity}
                  onChange={handleSimulationInput}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleRunSimulation}
                disabled={simulating}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Play size={18} />
                {simulating ? "Running Simulation..." : "Run Simulation"}
              </button>

              <p className="mt-2 text-xs text-gray-500">
                Results are analytical estimates based on the current
                prototype model and its assumptions.
              </p>
            </div>
          </section>


          {/* SIMULATION RESULTS */}

          {simulationResult && results && metrics && (
            <div className="space-y-6">

              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Simulation Results
                  </h3>

                  <p className="text-sm text-gray-500">
                    Simulation #{simulationResult.simulation_id}
                  </p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    metrics.performance_status === "over_capacity"
                      ? "border border-red-200 bg-red-50 text-red-700"
                      : metrics.performance_status === "high_utilization"
                      ? "border border-amber-200 bg-amber-50 text-amber-700"
                      : "border border-green-200 bg-green-50 text-green-700"
                  }`}
                >
                  {metrics.performance_status.replaceAll("_", " ")}
                </span>
              </div>


              {/* RESULT CARDS */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <ResultCard
                  icon={Cpu}
                  title="CPU Utilization"
                  value={`${metrics.estimated_cpu_utilization}%`}
                  subtitle="Estimated CPU demand"
                />

                <ResultCard
                  icon={Server}
                  title="Memory Utilization"
                  value={`${metrics.estimated_memory_utilization}%`}
                  subtitle="Estimated memory demand"
                />

                <ResultCard
                  icon={Network}
                  title="Network Traffic"
                  value={`${metrics.estimated_network_traffic_mbps} Mbps`}
                  subtitle="Average estimated throughput"
                />

                <ResultCard
                  icon={Clock}
                  title="Response Latency"
                  value={
                    metrics.estimated_response_latency_ms == null
                      ? "Unavailable"
                      : `${metrics.estimated_response_latency_ms} ms`
                  }
                  subtitle="Heuristic estimate"
                />
              </div>


              {/* UTILIZATION CHART */}

              <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-gray-900">
                    Resource Utilization
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Estimated CPU and memory demand.
                  </p>

                  <div className="mt-6 space-y-6">
                    <UtilizationBar
                      label="CPU"
                      value={metrics.estimated_cpu_utilization}
                    />

                    <UtilizationBar
                      label="Memory"
                      value={metrics.estimated_memory_utilization}
                    />
                  </div>
                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-gray-900">
                    CPU vs Memory
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Estimated resource utilization percentage.
                  </p>

                  <div className="mt-5 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={utilizationData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                        />

                        <XAxis dataKey="name" />

                        <YAxis />

                        <Tooltip
                          formatter={(value) => [`${value}%`, "Utilization"]}
                        />

                        <Bar
                          dataKey="utilization"
                          fill="#6366f1"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>


              {/* COST COMPARISON */}

              <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <DollarSign size={22} className="text-indigo-600" />

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Estimated Monthly Cloud Cost
                    </h3>

                    <p className="text-xs text-gray-500">
                      Pricing source and limitations are shown for each provider.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {results.monthly_cost_estimates?.map((cost) => (
                    <div
                      key={cost.provider}
                      className="rounded-lg border border-gray-200 p-4"
                    >
                      <h4 className="font-bold capitalize text-gray-900">
                        {cost.provider}
                      </h4>

                      <p className="mt-3 text-2xl font-bold text-gray-900">
                        {cost.monthly_cost == null
                          ? "Unavailable"
                          : `$${Number(cost.monthly_cost).toFixed(2)}`}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {cost.monthly_cost == null
                          ? "Live pricing integration required"
                          : "Estimated monthly cost (USD)"}
                      </p>

                      {cost.compute_cost != null && (
                        <div className="mt-4 space-y-2 border-t border-gray-100 pt-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-500">Compute</span>
                            <span>${cost.compute_cost}</span>
                          </div>

                          <div className="flex justify-between">
                            <span className="text-gray-500">Storage</span>
                            <span>
  {cost.storage_cost == null
    ? "Not included"
    : `$${Number(cost.storage_cost).toFixed(2)}`}
</span>
                          </div>

                          <div className="flex justify-between">
                            <span className="text-gray-500">Network</span>
                            <span>
  {cost.network_cost == null
    ? "Not included"
    : `$${Number(cost.network_cost).toFixed(2)}`}
</span>
                          </div>
                        </div>
                      )}

                      <p className="mt-4 text-xs text-amber-700">
  {cost.provider === "aws"
    ? "Official EC2 compute pricing; storage and networking excluded"
    : cost.pricing_status.replaceAll("_", " ")}
</p>
                    </div>
                  ))}
                </div>
              </section>


              {/* RECOMMENDATIONS */}

              <section className="rounded-xl border border-amber-200 bg-amber-50 p-6">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="text-amber-700" size={22} />

                  <h3 className="text-lg font-semibold text-amber-900">
                    System Recommendations
                  </h3>
                </div>

                <ul className="mt-4 space-y-3">
                  {results.recommendations?.map((recommendation, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm text-amber-900"
                    >
                      <CheckCircle size={17} className="mt-0.5 shrink-0" />
                      {recommendation}
                    </li>
                  ))}
                </ul>
              </section>


              {/* ASSUMPTIONS */}

              <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-gray-900">
                  Simulation Assumptions and Limitations
                </h3>

                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-600">
                  {results.model_assumptions?.map((assumption, index) => (
                    <li key={index}>{assumption}</li>
                  ))}
                </ul>
              </section>

            </div>
          )}

        </div>
      )}


      {/* SAVED DIGITAL TWINS */}

      {!loading && (
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Saved Digital Twins
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Select an existing model to run another simulation.
            </p>
          </div>

          {twins.length === 0 ? (
            <p className="mt-5 text-sm text-gray-500">
              No Digital Twin models have been created yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-gray-100">
              {twins.map((twin) => (
                <button
                  type="button"
                  key={twin.id}
                  onClick={() => {
                    setSelectedTwin(twin);
                    setSimulationResult(null);
                    setError("");
                    setSuccess("");
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-4 text-left transition hover:bg-gray-50 ${
                    selectedTwin?.id === twin.id
                      ? "bg-indigo-50"
                      : ""
                  }`}
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {twin.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Model #{twin.id} · Intent #{twin.intent_id}
                    </p>
                  </div>

                  <span className="text-sm font-medium text-indigo-600">
                    {selectedTwin?.id === twin.id
                      ? "Selected"
                      : "Select Model →"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}


      {/* CURRENT SESSION SIMULATION HISTORY */}

      {simulationHistory.length > 0 && (
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Simulation History
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Simulations performed during this page session.
          </p>

          <div className="mt-4 divide-y divide-gray-100">
            {simulationHistory.map((item) => (
              <div
                key={item.simulationId}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    Simulation #{item.simulationId}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Digital Twin #{item.twinId} ·{" "}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSimulationResult({
                      simulation_id: item.simulationId,
                      digital_twin_id: item.twinId,
                      results: item.result,
                    });

                    window.scrollTo({
                      top: 0,
                      behavior: "smooth",
                    });
                  }}
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  View Results
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}

export default DigitalTwin;
