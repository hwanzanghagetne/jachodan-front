"use client";

import { useState } from "react";
import CommonModal from "@/components/common/CommonModal";
import ClickableImageUpload from "@/components/common/ClickableImageUpload";
import WorkDayDisplay from "@/components/common/WorkDayDisplay";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { AlbaFormData } from "@/types/alba";
import type { ScheduleDays } from "@/types/work";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type { AlbaFormData };

interface AlbaFormModalProps {
    open: boolean;
    onClose: () => void;
    onSave: (data: AlbaFormData) => Promise<boolean | void> | boolean | void;
    storeName: string;
    mode?: "create" | "edit";
    initialData?: AlbaFormData | null;
}

export default function AlbaFormModal({ open, onClose, onSave, storeName, mode = "create", initialData }: AlbaFormModalProps) {
    const [formData, setFormData] = useState<AlbaFormData>({
        albaName: "",
        albaPhone: "",
        workDays: [],
        albaEmail: "",
    });

    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [showAlert, setShowAlert] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const isEditMode = mode === "edit";

    // React 19: 렌더링 중 상태 업데이트 패턴 (useEffect 대신)
    const [prevOpen, setPrevOpen] = useState(open);
    const [prevInitialData, setPrevInitialData] = useState(initialData);

    if (open !== prevOpen || initialData !== prevInitialData) {
        setPrevOpen(open);
        setPrevInitialData(initialData);
        if (open && initialData) {
            setFormData({
                albaName: initialData.albaName,
                albaPhone: initialData.albaPhone,
                workDays: initialData.workDays,
                albaEmail: initialData.albaEmail,
            });
        }
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData((prev) => ({ ...prev, profileImage: file }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleInputChange = <K extends keyof AlbaFormData>(field: K, value: AlbaFormData[K]) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const formatPhoneNumber = (value: string) => {
        const numbers = value.replace(/[^\d]/g, "");

        if (numbers.length <= 3) {
            return numbers;
        } else if (numbers.length <= 7) {
            return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
        } else {
            return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
        }
    };

    const handlePhoneChange = (value: string) => {
        const formatted = formatPhoneNumber(value);
        setFormData((prev) => ({ ...prev, albaPhone: formatted }));
    };

    const toggleWorkDay = (day: ScheduleDays) => {
        setFormData((prev) => ({
            ...prev,
            workDays: prev.workDays.includes(day) ? prev.workDays.filter((d) => d !== day) : [...prev.workDays, day],
        }));
    };

    const handleSave = async () => {
        if (isSaving) return;

        setIsSaving(true);
        const saved = await Promise.resolve(onSave(formData));
        setIsSaving(false);
        if (saved !== false) {
            setShowAlert(true);
        }
    };

    const handleAlertClose = () => {
        setShowAlert(false);
        handleClose();
    };

    const handleClose = () => {
        setFormData({
            albaName: "",
            albaPhone: "",
            workDays: [],
            albaEmail: "",
        });
        setImagePreview(null);
        onClose();
    };

    const handleModalClick = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    return (
        <div onClick={handleModalClick}>
            <CommonModal
                open={open}
                onClose={handleClose}
                title={isEditMode ? "알바 수정" : "알바 추가"}
                size="md"
                footer={
                    <>
                        <Button variant="outline" onClick={handleClose} disabled={isSaving}>
                            취소
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={isSaving || !formData.albaName || (!isEditMode && formData.workDays.length === 0)}
                        >
                            {isEditMode ? "저장" : "등록"}
                        </Button>
                    </>
                }
            >
                <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                    <ClickableImageUpload
                        imagePreview={imagePreview}
                        onImageChange={handleImageChange}
                        emptyText="프로필 사진 없음"
                        size="md"
                        rounded={true}
                        id="alba-profile-image"
                    />

                    <div className="space-y-2">
                        <Label htmlFor="albaName">이름</Label>
                        <Input
                            id="albaName"
                            value={formData.albaName}
                            onChange={(e) => handleInputChange("albaName", e.target.value)}
                            placeholder="이름을 입력하세요"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="albaPhone">연락처</Label>
                        <Input
                            id="albaPhone"
                            value={formData.albaPhone}
                            onChange={(e) => handlePhoneChange(e.target.value)}
                            placeholder="010-1234-5678"
                            maxLength={13}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>근무요일</Label>
                        <WorkDayDisplay
                            days={formData.workDays}
                            mode="all"
                            size="md"
                            selectable
                            onToggle={toggleWorkDay}
                            className="gap-2"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="albaEmail">이메일</Label>
                        <Input
                            id="albaEmail"
                            type="email"
                            value={formData.albaEmail}
                            onChange={(e) => handleInputChange("albaEmail", e.target.value)}
                            placeholder="example@email.com"
                        />
                    </div>
                </div>
            </CommonModal>

            <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{isEditMode ? "수정 완료" : "등록 완료"}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {isEditMode ? "알바 정보가 수정되었습니다" : `${storeName} 근무를 환영합니다`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={handleAlertClose}>확인</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

