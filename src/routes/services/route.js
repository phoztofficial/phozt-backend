import { NextResponse } from 'next/server';
// Import your MongoDB / Database connection here

export async function GET() {
  try {
    // Replace with DB query: const services = await Service.find({});
    const services = [
      {
        id: '1',
        category: 'CORPORATE',
        title: 'Product Launch Events',
        description: 'High-impact unveilings, media interactions, and experiential brand activations.',
        eventsCount: '195+ Events',
        timeline: '30-90 Days',
        startingPrice: 'From 2.5L',
        includedServices: ['Photography', 'Decoration', 'Catering', 'AV Systems'],
        rating: 4.9,
        reviewCount: 230,
      },
    ];

    return NextResponse.json(services, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch services' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    // Save to DB: const newService = await Service.create(body);

    return NextResponse.json({ message: 'Service Created', data: body }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save service' }, { status: 500 });
  }
}