import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ItemFormData } from "../hooks/useItemForm";

interface ItemFormFieldsProps {
    mode: "create" | "edit";
    formData: ItemFormData;
    onInputChange: (field: keyof ItemFormData, value: string | number) => void;
}

function toSafeNonNegativeNumber(value: string): number {
    if (value.trim() === "") return 0;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    return parsed;
}

export function ItemFormFields({ mode, formData, onInputChange }: ItemFormFieldsProps) {
    const [stockAmountInput, setStockAmountInput] = useState(String(formData.stockAmount ?? 0));
    const [bufferAmountInput, setBufferAmountInput] = useState(String(formData.bufferAmount ?? 0));
    const [prevStockAmount, setPrevStockAmount] = useState(formData.stockAmount);
    const [prevBufferAmount, setPrevBufferAmount] = useState(formData.bufferAmount);

    // React 19 lint 규칙 대응: props 변경 시 렌더링 단계에서 입력 상태 동기화
    if (prevStockAmount !== formData.stockAmount) {
        setPrevStockAmount(formData.stockAmount);
        setStockAmountInput(String(formData.stockAmount ?? 0));
    }
    if (prevBufferAmount !== formData.bufferAmount) {
        setPrevBufferAmount(formData.bufferAmount);
        setBufferAmountInput(String(formData.bufferAmount ?? 0));
    }

    const handleStockBlur = () => {
        onInputChange("stockAmount", toSafeNonNegativeNumber(stockAmountInput));
    };

    const handleBufferBlur = () => {
        onInputChange("bufferAmount", toSafeNonNegativeNumber(bufferAmountInput));
    };

    return (
        <>
            <div className="space-y-2">
                <Label htmlFor="itemName">상품명</Label>
                <Input
                    id="itemName"
                    value={formData.itemName}
                    onChange={(event) => onInputChange("itemName", event.target.value)}
                    placeholder="상품명을 입력하세요"
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="stockAmount">재고 수량 {mode === "create" && "(실제재고)"}</Label>
                <Input
                    id="stockAmount"
                    type="number"
                    min="0"
                    value={stockAmountInput}
                    onChange={(event) => setStockAmountInput(event.target.value)}
                    onBlur={handleStockBlur}
                    placeholder="재고 수량을 입력하세요"
                />
            </div>

            {mode !== "create" && (
                <div className="space-y-2">
                    <Label htmlFor="bufferAmount">적정 수량</Label>
                    <Input
                        id="bufferAmount"
                        type="number"
                        min="0"
                        value={bufferAmountInput}
                        onChange={(event) => setBufferAmountInput(event.target.value)}
                        onBlur={handleBufferBlur}
                        placeholder="적정 수량을 입력하세요"
                    />
                </div>
            )}
        </>
    );
}
