"use client";

import { useState } from "react";
import CommonModal from "@/components/common/CommonModal";
import StatusBadge from "@/components/common/StatusBadge";
import WorkDayDisplay from "@/components/common/WorkDayDisplay";
import { Button } from "@/components/ui/button";
import type { AlbaListItem } from "@/types/alba";
import type { ScheduleDays } from "@/types/work";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AlbaDetailModalProps {
    open: boolean;
    alba: AlbaListItem | null;
    onClose: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
}

export default function AlbaDetailModal({ open, alba, onClose, onEdit, onDelete }: AlbaDetailModalProps) {
    const workDaysKey = alba?.workDays.join(",") ?? "";
    const [currentSlide, setCurrentSlide] = useState(0);
    const [prevWorkDaysKey, setPrevWorkDaysKey] = useState(workDaysKey);
    const [imageLoadFailed, setImageLoadFailed] = useState(false);

    // workDays가 변경되면 슬라이드 초기화
    if (workDaysKey !== prevWorkDaysKey) {
        setCurrentSlide(0);
        setPrevWorkDaysKey(workDaysKey);
        setImageLoadFailed(false);
    }

    const handleSlideChange = (direction: "prev" | "next") => {
        if (!alba) return;

        setCurrentSlide((prev) => {
            if (direction === "next") {
                return (prev + 1) % alba.workDays.length;
            } else {
                return prev === 0 ? alba.workDays.length - 1 : prev - 1;
            }
        });
    };

    const getVisibleWorkDays = (): ScheduleDays[] => {
        if (!alba || alba.workDays.length === 0) return [];

        // 3개 이하면 그대로 반환
        if (alba.workDays.length <= 3) {
            return alba.workDays;
        }

        // 4개 이상이면 캐러셀로 3개씩 보여주기
        const days: ScheduleDays[] = [];
        for (let i = 0; i < 3; i++) {
            const index = (currentSlide + i) % alba.workDays.length;
            days.push(alba.workDays[index]);
        }
        return days;
    };

    if (!alba) return null;

    return (
        <CommonModal
            open={open}
            onClose={onClose}
            title="알바 정보"
            size="md"
            footer={
                <>
                    {onEdit && (
                        <Button variant="outline" onClick={onEdit}>
                            수정
                        </Button>
                    )}
                    {onDelete && (
                        <Button variant="destructive" onClick={onDelete}>
                            삭제
                        </Button>
                    )}
                    <Button onClick={onClose}>닫기</Button>
                </>
            }
        >
            <div className="space-y-6">
                {/* 상단: 고용상태 (좌) + 근무상태 (우) */}
                <div className="flex items-center justify-end gap-2">
                    {/* 좌측: 고용상태 */}
                    <StatusBadge type="employment" status={alba.albaStatus} size="md" />

                    {/* 우측: 근무상태 (퇴사자 제외) */}
                    {alba.albaStatus !== "RESIGN" && alba.workStatus && (
                        <StatusBadge type="work" status={alba.workStatus} size="md" />
                    )}
                </div>

                {/* 중앙: 프로필 이미지 */}
                <div className="flex justify-center pb-4">
                    <div className="w-48 h-48 bg-muted rounded-full flex items-center justify-center">
                        {alba.imageId && !imageLoadFailed ? (
                            <img
                                src={`/api/backend/img/find/${alba.imageId}`}
                                alt={`${alba.albaName} 프로필`}
                                className="w-48 h-48 rounded-full object-cover"
                                onError={() => setImageLoadFailed(true)}
                            />
                        ) : (
                            <span className="text-3xl font-bold text-muted-foreground">{alba.albaName.charAt(0)}</span>
                        )}
                    </div>
                </div>

                {/* 하단: 정보 영역 */}
                <div className="grid grid-cols-2 gap-6">
                    {/* 좌하단: 이름 + 연락처 */}
                    <div className="space-y-3">
                        <div>
                            <p className="font-semibold text-2xl">{alba.albaName}</p>
                            <p className="text-lg">{alba.albaPhone}</p>
                        </div>
                    </div>

                    {/* 우하단: 근무요일 */}
                    <div className="space-y-2">
                        <p className="font-medium">근무요일</p>

                        {/* 캐러셀: 3개씩 보여주기 */}
                        <div className="relative flex items-center justify-center gap-2">
                            {/* 좌측 화살표 */}
                            {alba.workDays.length > 3 && (
                                <button
                                    onClick={() => handleSlideChange("prev")}
                                    className="bg-white shadow-md rounded-full p-1 hover:bg-gray-100"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                            )}

                            {/* 3개의 근무요일 표시 */}
                            <WorkDayDisplay days={getVisibleWorkDays()} mode="selected" size="md" className="gap-2" />

                            {/* 우측 화살표 */}
                            {alba.workDays.length > 3 && (
                                <button
                                    onClick={() => handleSlideChange("next")}
                                    className="bg-white shadow-md rounded-full p-1 hover:bg-gray-100"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </CommonModal>
    );
}
