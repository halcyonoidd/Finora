
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.FINORA_API_URL;

async function getAccessToken() {
  const cookieStore = await cookies();
  return cookieStore.get('finora_access_token')?.value;
}

export async function GET() {
  try {
    const token = await getAccessToken();

    if (!token) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 401 },
      );
    }

    if (!API_URL) {
      return NextResponse.json(
        { message: 'API URL is not configured' },
        { status: 500 },
      );
    }

    const response = await fetch(`${API_URL}/categories`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Failed to fetch categories' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getAccessToken();

    if (!token) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 401 },
      );
    }

    if (!API_URL) {
      return NextResponse.json(
        { message: 'API URL is not configured' },
        { status: 500 },
      );
    }

    const body = await request.json();

    const response = await fetch(`${API_URL}/categories`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Failed to create category' },
      { status: 500 },
    );
  }
}
