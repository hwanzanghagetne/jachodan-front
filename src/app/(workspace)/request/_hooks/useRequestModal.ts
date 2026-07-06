"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { type RequestListItem, type RequestType } from "@/types/item";
import { type AlbaListItemResponse } from "@/types/alba";
import { getRequestDetail, updateRequest, deleteRequest, getAlbaList } from "@/lib/api";
import { useSession } from "next-auth/react";

export interface UseRequestModalOptions {
    onUpdate?: () => void;
}

export function useRequestModal(options?: UseRequestModalOptions) {
    const { data: session } = useSession();
    const storeId = session?.storeId;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<RequestListItem | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editAmount, setEditAmount] = useState<number | undefined>(undefined);
    const [editRequestType, setEditRequestType] = useState<RequestType | undefined>(undefined);
    const [albaList, setAlbaList] = useState<AlbaListItemResponse[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const fetchAlbaList = async () => {
            if (!storeId) return;
            const result = await getAlbaList(storeId);
            if (result.data) {
                setAlbaList(result.data);
            }
        };
        fetchAlbaList();
    }, [storeId]);

    const handleRowClick = async (request: RequestListItem) => {
        if (!storeId) {
            toast.error("매장 정보를 확인할 수 없습니다.");
            return;
        }

        setSelectedRequest(request);
        setIsModalOpen(true);
        setIsEditMode(false);

        const result = await getRequestDetail(request.requestId, storeId);
        if (result.data) {
            setSelectedRequest({
                ...request,
                ...result.data,
            });
        }
    };

    const handleEditClick = () => {
        if (selectedRequest) {
            setEditAmount(selectedRequest.requestAmount);
            setEditRequestType(selectedRequest.requestType);
            setIsEditMode(true);
        }
    };

    const handleCancelEdit = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        setIsModalOpen(false);
        setIsEditMode(false);
        setEditAmount(undefined);
        setEditRequestType(undefined);
    };

    const handleSaveEdit = async (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (isSaving) return;

        if (!storeId) {
            toast.error("매장 정보를 확인할 수 없습니다.");
            return;
        }

        if (!selectedRequest) {
            toast.error("요청 정보가 올바르지 않습니다.");
            return;
        }

        if (editAmount == null || !Number.isFinite(editAmount) || editAmount < 1) {
            toast.error("수량은 1 이상의 숫자여야 합니다.");
            return;
        }

        const matchedAlba = albaList.find(
            (alba) => alba.albaName === selectedRequest.albaName
        );
        if (!matchedAlba) {
            toast.error("요청자 정보를 찾을 수 없습니다.");
            return;
        }

        setIsSaving(true);
        const result = await updateRequest(selectedRequest.requestId, {
            albaId: matchedAlba.albaId,
            requestAmount: editAmount,
            requestDate: selectedRequest.requestDate,
            requestType: editRequestType!,
        }, storeId);
        setIsSaving(false);

        if (result.error) {
            toast.error("요청 수정에 실패했습니다.");
            return;
        }
        options?.onUpdate?.();
        toast.success("요청이 수정되었습니다.");

        setIsModalOpen(false);
        setIsEditMode(false);
        setEditAmount(undefined);
        setEditRequestType(undefined);
    };

    const handleDelete = async () => {
        if (isDeleting) return;

        if (!storeId) {
            toast.error("매장 정보를 확인할 수 없습니다.");
            return;
        }

        if (!selectedRequest) return;

        setIsDeleting(true);
        const result = await deleteRequest(selectedRequest.requestId, storeId);
        setIsDeleting(false);

        if (result.error) {
            toast.error("요청 삭제에 실패했습니다.");
            return;
        }

        options?.onUpdate?.();
        toast.success("요청이 삭제되었습니다.");

        setIsModalOpen(false);
        setIsEditMode(false);
        setEditAmount(undefined);
        setEditRequestType(undefined);
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setIsEditMode(false);
        setEditAmount(undefined);
        setEditRequestType(undefined);
    };

    return {
        // 모달 상태
        isModalOpen,
        selectedRequest,
        isEditMode,

        // 편집 상태
        editAmount,
        setEditAmount,
        editRequestType,
        setEditRequestType,
        isSaving,
        isDeleting,

        // 핸들러
        handleRowClick,
        handleEditClick,
        handleCancelEdit,
        handleSaveEdit,
        handleDelete,
        handleModalClose,
    };
}
