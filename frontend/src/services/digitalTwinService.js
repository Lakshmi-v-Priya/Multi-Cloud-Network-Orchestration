
import api from "./api";

// Generate a Digital Twin from a saved infrastructure intent
export const generateDigitalTwin = async (intentId) => {
  const response = await api.post(
    `/digital-twin/generate/${intentId}`
  );

  return response.data;
};

// Get all Digital Twins belonging to the logged-in user
export const getMyDigitalTwins = async () => {
  const response = await api.get("/digital-twin/");
  return response.data;
};

// Get one Digital Twin
export const getDigitalTwin = async (twinId) => {
  const response = await api.get(`/digital-twin/${twinId}`);
  return response.data;
};

// Run a workload simulation
export const runDigitalTwinSimulation = async (
  twinId,
  simulationInputs
) => {
  const response = await api.post(
    `/digital-twin/simulate/${twinId}`,
    simulationInputs
  );

  return response.data;
};

// Retrieve a previously saved simulation result
export const getSimulationResult = async (simulationId) => {
  const response = await api.get(
    `/digital-twin/results/${simulationId}`
  );

  return response.data;
};
