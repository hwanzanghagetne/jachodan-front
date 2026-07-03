"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAttendance } from "@/hooks/useAttendance";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

export function AttendanceSection() {
    const { cardStates, isLoading } = useAttendance();

    const checkedInCount = cardStates.filter((card) => card.status === "checkedIn").length;
    const checkedOutCount = cardStates.filter((card) => card.status === "checkedOut").length;
    const idleCount = cardStates.filter((card) => card.status === "none").length;

    const topCards = cardStates.slice(0, 4);

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-semibold">알바생 출퇴근</CardTitle>
                    <Link href="/schedule" className="text-primary">
                        <ChevronRight className="h-5 w-5" />
                    </Link>
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                        출퇴근 현황을 불러오는 중입니다.
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            <div className="rounded-md bg-emerald-50 text-emerald-700 py-2">
                                출근 {checkedInCount}명
                            </div>
                            <div className="rounded-md bg-violet-50 text-violet-700 py-2">
                                퇴근 {checkedOutCount}명
                            </div>
                            <div className="rounded-md bg-muted text-muted-foreground py-2">
                                미출근 {idleCount}명
                            </div>
                        </div>

                        {topCards.length === 0 ? (
                            <div className="py-6 text-center text-sm text-muted-foreground">
                                등록된 알바가 없습니다.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {topCards.map((card) => (
                                    <div
                                        key={card.employeeId}
                                        className="flex items-center justify-between text-sm border-b pb-2 last:border-0 last:pb-0"
                                    >
                                        <span className="font-medium truncate">{card.employeeName}</span>
                                        <span className="text-muted-foreground">
                                            {card.status === "checkedIn" && `출근 ${card.startTime}`}
                                            {card.status === "checkedOut" && `퇴근 ${card.endTime}`}
                                            {card.status === "none" && "미출근"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
