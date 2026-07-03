import Image from "next/image";
import { ItemListItem } from "@/types/item";
import FavoriteButton from "@/components/common/FavoriteButton";
import StockInfo from "@/components/common/StockInfo";
import StockControl, { StockInOutParams } from "@/components/common/StockControl";
import ItemRequestIndicator from "./ItemRequestIndicator";

interface ItemCardViewProps {
    item: ItemListItem;
    onToggleFavorite: (itemId: number) => void;
    onStockInOut: (itemId: number, params: StockInOutParams) => void;
    onStockAdjust: (itemId: number, newStock: number) => void;
}

export default function ItemCardView({ item, onToggleFavorite, onStockInOut, onStockAdjust }: ItemCardViewProps) {
    const imageUrl = item.imageId ? `/api/backend/img/find/${item.imageId}` : null;

    return (
        <div>
            <div className="relative aspect-square bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground overflow-hidden">
                {imageUrl ? (
                    <Image src={imageUrl} alt={item.itemName} fill className="object-cover" unoptimized />
                ) : (
                    "No Image"
                )}
                <ItemRequestIndicator item={item} variant="card" />
            </div>
            <div className="flex items-center justify-between pt-2">
                <p className="font-medium text-lg truncate flex-1">{item.itemName}</p>
                <FavoriteButton isPin={item.isPinned} onToggle={() => onToggleFavorite(item.itemId)} size={16} />
            </div>
            <StockInfo item={item} />
            <StockControl
                itemName={item.itemName}
                currentStock={item.stockAmount}
                onStockInOut={(params) => onStockInOut(item.itemId, params)}
                onStockAdjust={(newStock) => onStockAdjust(item.itemId, newStock)}
                variant="card"
            />
        </div>
    );
}
