import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const tripPlan = await prisma.tripPlan.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        status: true,
        output: true,
      },
    });

    if (!tripPlan) {
      return NextResponse.json(
        {
          success: false,
          message: "Trip plan not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        tripPlan,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching trip plan:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch trip plan",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const tripPlan = await prisma.tripPlan.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!tripPlan) {
      return NextResponse.json(
        {
          success: false,
          message: "Trip plan not found",
        },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.tripPlanStatus.deleteMany({
        where: { tripPlanId: id },
      }),
      prisma.tripPlanOutput.deleteMany({
        where: { tripPlanId: id },
      }),
      prisma.tripPlan.delete({
        where: { id },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Trip plan deleted successfully",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting trip plan:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete trip plan",
      },
      { status: 500 }
    );
  }
}
