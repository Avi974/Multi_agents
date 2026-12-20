import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

    const tripPlans = await prisma.tripPlan.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(
      {
        success: true,
        tripPlans,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching trip plans:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch trip plans",
      },
      { status: 500 }
    );
  }
}
