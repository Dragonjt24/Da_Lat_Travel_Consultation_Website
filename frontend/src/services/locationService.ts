
import type { Location } from "../types/location"
import { apiRequest } from "./apiClient"

export async function getLocations(): Promise<Location[]> {
  return apiRequest<Location[]>("/api/v1/location")
}

export async function getLocationById(
  id: string,
): Promise<Location> {
  return apiRequest<Location>(`/api/v1/location/${encodeURIComponent(id)}`)
}
