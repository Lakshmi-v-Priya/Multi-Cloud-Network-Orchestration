import api from "./api";

export const checkAwsConnection = async () => {
  const response = await api.get("/aws/connection");
  return response.data;
};