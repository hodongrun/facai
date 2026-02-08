import { config } from '@/config';
import type {
  User,
  RegisterResponse,
  Room,
  ScoreTransfer,
  GameHistory,
  SettlementResult,
} from '@/types';

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.apiUrl;
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('sumscore_token');
  }

  private setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sumscore_token', token);
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  // User APIs
  async register(deviceId: string, nickname?: string): Promise<RegisterResponse> {
    const response = await this.request<RegisterResponse>('/api/user/register', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, nickname }),
    });
    this.setToken(response.token);
    return response;
  }

  async getProfile(): Promise<User> {
    return this.request<User>('/api/user/profile');
  }

  async updateProfile(data: { nickname?: string; avatar_url?: string }): Promise<User> {
    return this.request<User>('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getHistory(): Promise<GameHistory[]> {
    return this.request<GameHistory[]>('/api/user/history');
  }

  // Room APIs
  async getCurrentRoom(): Promise<Room | null> {
    const response = await this.request<{ room: Room | null }>('/api/room/current');
    return response.room;
  }

  async createRoom(name?: string): Promise<Room> {
    return this.request<Room>('/api/room/create', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async getRoom(code: string): Promise<Room> {
    return this.request<Room>(`/api/room/${code}`);
  }

  async getRoomById(id: string): Promise<Room> {
    return this.request<Room>(`/api/room/id/${id}`);
  }

  async joinRoomById(id: string): Promise<Room> {
    // 先通过ID获取房间信息，再用code加入
    const room = await this.getRoomById(id);
    return this.joinRoom(room.code);
  }

  async joinRoom(code: string): Promise<Room> {
    return this.request<Room>(`/api/room/${code}/join`, {
      method: 'POST',
    });
  }

  async leaveRoom(code: string): Promise<void> {
    await this.request<{ message: string }>(`/api/room/${code}/leave`, {
      method: 'POST',
    });
  }

  async settleRoom(code: string): Promise<SettlementResult> {
    return this.request<SettlementResult>(`/api/room/${code}/settle`, {
      method: 'POST',
    });
  }

  // Score APIs
  async transferScore(
    code: string,
    data: { loser_id: string; winner_id: string; amount: number; note?: string }
  ): Promise<ScoreTransfer> {
    return this.request<ScoreTransfer>(`/api/room/${code}/score`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTransfers(code: string): Promise<ScoreTransfer[]> {
    return this.request<ScoreTransfer[]>(`/api/room/${code}/transfers`);
  }

  async revokeTransfer(code: string, transferId: string): Promise<void> {
    await this.request<{ message: string }>(`/api/room/${code}/transfer/${transferId}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient();
