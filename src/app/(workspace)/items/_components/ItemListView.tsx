import Image from "next/image";
import { ItemListItem } from "@/types/item";
import FavoriteButton from "@/components/common/FavoriteButton";
import StockInfo from "@/components/common/StockInfo";
import StockControl, { StockInOutParams } from "@/components/common/StockControl";
import ItemRequestIndicator from "./ItemRequestIndicator";

interface ItemListViewProps {
    item: ItemListItem;
    onToggleFavorite: (itemId: number) => void;
    onStockInOut: (itemId: number, params: StockInOutParams) => void;
    onStockAdjust: (itemId: number, newStock: number) => void;
}

export default function ItemListView({ item, onToggleFavorite, onStockInOut, onStockAdjust }: ItemListViewProps) {
    const imageUrl = item.imageId ? `/api/backend/img/find/${item.imageId}` : null;

    return (
        <>
            <div className="flex items-center gap-4 flex-1">
                <div className="relative w-16 h-16 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground shrink-0 overflow-hidden">
                    {imageUrl ? (
                        <Image src={imageUrl} alt={item.itemName} fill className="object-cover" unoptimized />
                    ) : (
                        "No"
                    )}
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{item.itemName}</p>
                        <FavoriteButton isPin={item.isPinned} onToggle={() => onToggleFavorite(item.itemId)} size={18} />
                    </div>
                    <StockInfo item={item} />
                </div>
            </div>

            <div className="flex-1 flex items-center justify-center">
                <ItemRequestIndicator item={item} variant="list" />
            </div>

            <div className="flex-1 flex items-center justify-end">
                <StockControl
                    itemName={item.itemName}
                    currentStock={item.stockAmount}
                    onStockInOut={(params) => onStockInOut(item.itemId, params)}
                    onStockAdjust={(newStock) => onStockAdjust(item.itemId, newStock)}
                    variant="list"
                />
            </div>
        </>
    );
}
