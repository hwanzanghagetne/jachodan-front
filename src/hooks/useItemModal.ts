import { useState } from "react";
import { ItemDetailResponse } from "@/types/item";
import { ItemFormData } from "@/app/(workspace)/items/_components/ItemModalContent";
import { createItem, getItemDetail, updateItem, deleteItem } from "@/lib/api";
import { useSession } from "next-auth/react";

interface UseItemModalProps {
    refetch: () => Promise<void>;
    updateItemLocally?: (itemId: number, updates: Partial<{ isPinned: boolean }>) => void;
}

export function useItemModal({ refetch, updateItemLocally }: UseItemModalProps) {
    const { data: session } = useSession();
    const storeId = session?.storeId;

    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<"create" | "detail" | "edit">("create");
    const [selectedItem, setSelectedItem] = useState<ItemDetailResponse | null>(null);
    const [formData, setFormData] = useState<ItemFormData | null>(null);
    const [showSaveAlert, setShowSaveAlert] = useState(false);
    const [showDeleteAlert, setShowDeleteAlert] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleOpenCreateModal = () => {
        setModalMode("create");
        setSelectedItem(null);
        setModalOpen(true);
    };

    const handleOpenDetailModal = async (itemId: number) => {
        if (!storeId) {
            console.error("storeId is missing");
            return;
        }

        setModalMode("detail");
        setIsLoading(true);
        setModalOpen(true);

        const result = await getItemDetail(itemId, storeId);

        if (result.error) {
            console.error("Failed to fetch item detail:", result.error);
            setIsLoading(false);
            return;
        }

        setSelectedItem(result.data);
        setIsLoading(false);
    };

    const handleCloseModal = () => {
        setModalOpen(false);
        setTimeout(() => {
            setSelectedItem(null);
            setFormData(null);
        }, 200);
    };

    const handleModeChange = (mode: "detail" | "edit") => {
        setModalMode(mode);
    };

    const handleFormChange = (data: ItemFormData) => {
        setFormData(data);
    };

    const handleSave = async () => {
        if (!formData) return;
        if (!storeId) {
            console.error("storeId is missing");
            return;
        }
        if (isSaving) return;

        if (modalMode === "edit") {
            setShowSaveAlert(true);
        } else if (modalMode === "create") {
            setIsSaving(true);
            const result = await createItem(
                {
                    itemName: formData.itemName,
                    stockAmount: formData.stockAmount,
                    file: formData.imageFile,
                },
                storeId
            );

            if (result.error) {
                console.error("Failed to create item:", result.error);
                setIsSaving(false);
                return;
            }

            await refetch();
            setIsSaving(false);
            handleCloseModal();
        }
    };

    const handleSaveConfirm = async () => {
        if (!formData || !selectedItem) return;
        if (!storeId) {
            console.error("storeId is missing");
            return;
        }
        if (isSaving) return;

        setIsSaving(true);
        const result = await updateItem(
            selectedItem.itemId,
            {
                bufferAmount: formData.bufferAmount ?? selectedItem.bufferAmount,
                isPinned: selectedItem.isPinned ?? false,
                itemName: formData.itemName,
                targetAmount: selectedItem.stockAmount,
                file: formData.imageFile,
            },
                storeId
        );

        if (result.error) {
            console.error("Failed to update item:", result.error);
            setShowSaveAlert(false);
            setIsSaving(false);
            return;
        }

        await refetch();
        setShowSaveAlert(false);
        setIsSaving(false);
        handleCloseModal();
    };

    const handleToggleFavorite = async () => {
        if (!selectedItem) return;
        if (!storeId) {
            console.error("storeId is missing");
            return;
        }

        const newPinnedState = !(selectedItem.isPinned ?? false);
        setSelectedItem({ ...selectedItem, isPinned: newPinnedState });

        const result = await updateItem(
            selectedItem.itemId,
            {
                bufferAmount: selectedItem.bufferAmount,
                isPinned: newPinnedState,
                itemName: selectedItem.itemName,
                targetAmount: 0,
            },
            storeId
        );

        if (result.error) {
            setSelectedItem({ ...selectedItem, isPinned: !newPinnedState });
            console.error("Failed to toggle favorite:", result.error);
            return;
        }

        updateItemLocally?.(selectedItem.itemId, { isPinned: newPinnedState });
    };

    const handleDelete = () => {
        setShowDeleteAlert(true);
    };

    const handleDeleteConfirm = async () => {
        if (!selectedItem) return;
        if (!storeId) {
            console.error("storeId is missing");
            return;
        }
        if (isDeleting) return;

        setIsDeleting(true);
        const result = await deleteItem(selectedItem.itemId, storeId);

        if (result.error) {
            console.error("Failed to delete item:", result.error);
            setShowDeleteAlert(false);
            setIsDeleting(false);
            return;
        }

        await refetch();
        setShowDeleteAlert(false);
        setIsDeleting(false);
        handleCloseModal();
    };

    return {
        modalOpen,
        modalMode,
        selectedItem,
        formData,
        showSaveAlert,
        showDeleteAlert,
        isLoading,
        isSaving,
        isDeleting,
        handleOpenCreateModal,
        handleOpenDetailModal,
        handleCloseModal,
        handleModeChange,
        handleFormChange,
        handleToggleFavorite,
        handleSave,
        handleSaveConfirm,
        handleDelete,
        handleDeleteConfirm,
        setShowSaveAlert,
        setShowDeleteAlert,
    };
}


