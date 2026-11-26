// Shapes mirror the Android models in com.forbittechnology.sultanr.models

export interface Geo {
  acc?: "ON" | "OFF" | string;
  lat: number;
  lng: number;
  speed?: number;
  update_time?: string;
  active_time?: string;
  devicetime?: string;
  fuel_line?: string;
  charging?: string;
  voltage_level?: string;
  number_of_satellite?: number;
  gsm_signal_strength?: number;
  external_voltage?: number;
  temperature?: number;
  /** odometer in metres */
  milage?: number;
}

export interface Boundary {
  lat: number;
  lng: number;
  radius: number;
  active: boolean;
}

export interface User {
  _id?: string;
  name?: string;
  email?: string;
  contact?: string;
  image?: string;
  address?: string;
  organization_name?: string;
}

export interface Device {
  id: string;
  driver_name?: string;
  driver_phone?: string;
  driver_photo?: string;
  registration_number?: string;
  code?: string;
  vehicle_type?: number;
  device_sim_number?: string;
  center_number?: string;
  device_model?: string;
  /** km per litre */
  mileage?: number;
  /** litres per hour while in traffic */
  congestion_consumption?: number;
  is_inactive?: boolean;
  uid?: User;
  max_temp?: number;
  min_temp?: number;
  speed_limit?: number;
  geo?: Geo;
  boundary?: Boundary;
}

export interface Alert {
  _id: string;
  title?: string;
  message?: string;
  date?: string;
  lat?: number;
  lng?: number;
}

export interface TripReport {
  status: "ON" | "OFF" | string;
  /** "HH:mm" or "-" */
  start: string;
  end: string;
  distance: number;
  /** seconds */
  duration: number;
}

export interface HourlyReport {
  /** hour 0–23 */
  _id: number;
  distance: number;
  start?: string;
  end?: string;
}

export interface DailyReportResponse {
  /** km */
  total_distance: number;
  /** seconds */
  running_time: number;
  congestion_time: number;
  hourly_report: HourlyReport[];
  trip_report: TripReport[];
}

export interface MonthlyData {
  _id: { day: number; month: number; year: number };
  /** metres */
  distance: number;
  idle_time: number;
  congestion_time: number;
  running_time: number;
  total_time: number;
  start_time?: string;
  end_time?: string;
}

export interface SpeedResponse {
  info?: { min: number; max: number; avg: number };
  frequency?: { _id: number; count: number; avg?: number }[];
  data?: { time: number; avg: number; max: number; min: number }[];
}

export interface PlaybackLocation {
  _id?: string;
  id?: string;
  geo: Geo;
  /** local (Dhaka) wall time; month is 0-based */
  date?: { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

export interface TravelReportResponse {
  count?: number;
  distance?: number;
  data: PlaybackLocation[];
}
