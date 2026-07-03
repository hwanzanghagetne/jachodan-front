import CustomPagination from "@/components/common/CustomPagination";
import { AttendanceCard } from "@/types/schedule";
import EmployeeCard from "./EmployeeCard";

interface EmployeeCardGridProps {
    cards: AttendanceCard[];
    isLoading?: boolean;
    hasCards?: boolean;
    currentPage: number;
    totalPages: number;
    onCardClick: (index: number) => void;
    onPageChange: (page: number) => void;
    getActualIndex: (index: number) => number;
}

export default function EmployeeCardGrid({
    cards,
    isLoading = false,
    hasCards = true,
    currentPage,
    totalPages,
    onCardClick,
    onPageChange,
    getActualIndex,
}: EmployeeCardGridProps) {
    return (
        <div className="rounded-lg border bg-white p-6 shadow-sm">
            <h2 className="pb-4 text-lg font-semibold">근무 직원</h2>
            {isLoading ? (
                <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">
                    직원 목록을 불러오는 중입니다.
                </div>
            ) : hasCards ? (
                <div className="grid grid-cols-3 gap-4">
                    {cards.map((card, index) => {
                        const actualIndex = getActualIndex(index);
                        return (
                            <EmployeeCard
                                key={card.employeeId}
                                card={card}
                                index={actualIndex}
                                onClick={() => onCardClick(actualIndex)}
                            />
                        );
                    })}
                </div>
            ) : (
                <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">
                    등록된 알바가 없습니다.
                </div>
            )}

            {/* 페이지네이션 */}
            {totalPages > 0 && (
                <div className="pt-4 pt-4 border-t">
                    <CustomPagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
                </div>
            )}
        </div>
    );
}
