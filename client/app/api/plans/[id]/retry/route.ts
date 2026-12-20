import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let tripPlanId: string | undefined;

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
    tripPlanId = id;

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

    await prisma.tripPlanStatus.upsert({
      where: { tripPlanId: id },
      update: {
        status: "processing",
        currentStep: "Restarting trip plan generation...",
      },
      create: {
        tripPlanId: id,
        status: "processing",
        currentStep: "Restarting trip plan generation...",
      },
    });

    const requestBody = {
      trip_plan_id: id,
      travel_plan: {
        name: tripPlan.name,
        destination: tripPlan.destination,
        starting_location: tripPlan.startingLocation,
        travel_dates: {
          start: tripPlan.travelDatesStart,
          end: tripPlan.travelDatesEnd || "",
        },
        date_input_type: tripPlan.dateInputType,
        duration: tripPlan.duration,
        traveling_with: tripPlan.travelingWith,
        adults: tripPlan.adults,
        children: tripPlan.children,
        age_groups: tripPlan.ageGroups,
        budget: tripPlan.budget,
        budget_currency: tripPlan.budgetCurrency,
        travel_style: tripPlan.travelStyle,
        budget_flexible: tripPlan.budgetFlexible,
        vibes: tripPlan.vibes,
        priorities: tripPlan.priorities,
        interests: tripPlan.interests || "",
        rooms: tripPlan.rooms,
        pace: tripPlan.pace,
        been_there_before: tripPlan.beenThereBefore || "",
        loved_places: tripPlan.lovedPlaces || "",
        additional_info: tripPlan.additionalInfo || "",
      },
    };

    const backendResponse = await fetch(
      `${process.env.BACKEND_API_URL}/api/plan/trigger`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!backendResponse.ok) {
      await prisma.tripPlanStatus.update({
        where: { tripPlanId: id },
        data: {
          status: "failed",
          currentStep: "Failed to restart trip plan generation",
        },
      });

      console.error("Backend API error:", await backendResponse.text());
      return NextResponse.json(
        {
          success: false,
          message: "Failed to retry trip planning",
        },
        { status: 500 }
      );
    }

    const responseData = await backendResponse.json();

    return NextResponse.json(
      {
        success: true,
        message: "Trip planning retry triggered successfully",
        response: responseData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error processing trip retry:", error);

    if (tripPlanId) {
      try {
        await prisma.tripPlanStatus.update({
          where: { tripPlanId },
          data: {
            status: "failed",
            currentStep: "Error occurred while retrying",
          },
        });
      } catch (statusError) {
        console.error("Failed to update status after error:", statusError);
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to retry trip plan",
      },
      { status: 500 }
    );
  }
}
