"use client";

import { useLayout } from "@/components/layouts/provider/LayoutProvider";
import ListPageFooter from "@/components/common/ListPageFooter";
import ListPageHeader from "@/components/common/ListPageHeader";
import { type AlbaFormData, type AlbaStatus } from "@/types/alba";
import { type WorkStatus } from "@/types/work";
import { EMPLOYMENT_FILTER_OPTIONS, WORK_STATUS_FILTER_OPTIONS } from "@/types/alba";
import { useEffect } from "react";
import { useAlbaData } from "@/hooks/useAlbaData";
import { deleteAlba, registerAlba } from "@/lib/api";
import { useAlbaFilter } from "@/hooks/useAlbaFilter";
import { useAlbaModal } from "@/hooks/useAlbaModal";
import { usePagination } from "@/hooks/usePagination";
import { useBackendSession } from "@/hooks/useBackendSession";
import { useAlbaPageFilters } from "./_hooks/useAlbaPageFilters";
import AlbaTable from "./_components/AlbaTable";
import AlbaFormModal from "./_components/AlbaFormModal";
import AlbaDetailModal from "./_components/AlbaDetailModal";
import { toast } from "sonner";

export default function AlbaPage() {
    const { setHeaderTitle } = useLayout();
    const { storeId, isLoading: sessionLoading } = useBackendSession();
    const itemsPerPage = 10;

    const { albaList, isLoading, error, refetch } = useAlbaData({ storeId });

    const {
        employmentFilter,
        workStatusFilter,
        searchValue,
        currentPage,
        setCurrentPage,
        handleEmploymentFilterChange,
        handleWorkStatusFilterChange,
        handleSearchChange,
    } = useAlbaPageFilters();

    const {
        isCreateModalOpen,
        isEditModalOpen,
        isDetailModalOpen,
        selectedAlba,
        openCreateModal,
        openDetailModal,
        openEditModal,
        closeCreateModal,
        closeDetailModal,
        closeEditModal,
    } = useAlbaModal();

    const filteredAlbaList = useAlbaFilter({
        albaList,
        employmentFilter,
        workStatusFilter,
        searchValue,
    });

    const {
        paginatedItems: paginatedAlbaList,
        totalPages,
        handlePageChange,
    } = usePagination({
        items: filteredAlbaList,
        itemsPerPage,
        currentPage,
        setCurrentPage,
        scrollToTop: false,
    });

    useEffect(() => {
        setHeaderTitle("알바관리");
    }, [setHeaderTitle]);

    const handleAddAlba = async (data: AlbaFormData): Promise<boolean> => {
        if (!storeId) {
            console.error("storeId is missing");
            toast.error("로그인 정보가 없어서 알바를 등록할 수 없습니다.");
            return false;
        }

        const result = await registerAlba({
            albaName: data.albaName,
            albaPhone: data.albaPhone,
            albaEmail: data.albaEmail?.trim() || undefined,
            albaStatus: "STAFF",
            scheduleTimes: data.workDays,
            storeId,
            file: data.profileImage,
        });

        if (result.error) {
            console.error("알바 등록 실패:", result.error);
            toast.error("알바 등록에 실패했습니다. 전화번호 중복 여부를 확인해주세요.");
            return false;
        }

        closeCreateModal();
        await refetch();
        toast.success("알바가 등록되었습니다.");
        return true;
    };

    const handleAlbaUpdate = (data: AlbaFormData) => {
        if (!selectedAlba) return;
        console.log("알바 수정:", selectedAlba.albaId, data);
        closeEditModal();
        refetch();
    };

    const handleAlbaDelete = async () => {
        if (!storeId || !selectedAlba) {
            toast.error("삭제할 알바 정보를 찾을 수 없습니다.");
            return;
        }

        const confirmed = window.confirm(`${selectedAlba.albaName} 알바를 삭제할까요?`);
        if (!confirmed) return;

        const result = await deleteAlba(storeId, selectedAlba.albaId);
        if (result.error) {
            toast.error(`알바 삭제 실패: ${result.error}`);
            return;
        }

        toast.success("알바가 삭제되었습니다.");
        closeDetailModal();
        await refetch();
    };

    if (sessionLoading || isLoading) {
        return (
            <div className="flex items-center justify-center p-10">
                <p>로딩 중...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center p-10">
                <p className="text-red-500">{error}</p>
            </div>
        );
    }

    return (
        <div className="p-10">
            <ListPageHeader
                filters={[
                    {
                        label: "고용상태",
                        value: employmentFilter,
                        options: EMPLOYMENT_FILTER_OPTIONS,
                        onChange: (value) => handleEmploymentFilterChange(value as AlbaStatus | "전체"),
                        placeholder: "고용상태 선택",
                    },
                    {
                        label: "근무상태",
                        value: workStatusFilter,
                        options: WORK_STATUS_FILTER_OPTIONS,
                        onChange: (value) => handleWorkStatusFilterChange(value as WorkStatus | "전체"),
                        placeholder: "근무상태 선택",
                    },
                ]}
                searchLabel="검색"
                searchValue={searchValue}
                onSearchChange={handleSearchChange}
                searchPlaceholder="이름으로 검색"
            />

            <AlbaTable albaList={paginatedAlbaList} onRowClick={openDetailModal} />

            <ListPageFooter
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                actionButton={{
                    label: "알바등록",
                    onClick: openCreateModal,
                    variant: "outline",
                }}
            />

            <AlbaFormModal
                open={isCreateModalOpen}
                onClose={closeCreateModal}
                onSave={handleAddAlba}
                storeName="자초단"
            />
            <AlbaFormModal
                open={isEditModalOpen}
                onClose={closeEditModal}
                onSave={handleAlbaUpdate}
                storeName="자초단"
                mode="edit"
                initialData={
                    selectedAlba
                        ? {
                              albaName: selectedAlba.albaName,
                              albaPhone: selectedAlba.albaPhone,
                              workDays: selectedAlba.workDays,
                              albaEmail: selectedAlba.albaEmail ?? "",
                          }
                        : null
                }
            />
            <AlbaDetailModal
                open={isDetailModalOpen}
                alba={selectedAlba}
                onClose={closeDetailModal}
                onEdit={openEditModal}
                onDelete={handleAlbaDelete}
            />
        </div>
    );
}
