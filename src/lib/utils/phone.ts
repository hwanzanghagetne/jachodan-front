// 숫자만 추출해 010-0000-0000 / 02-0000-0000 형태로 하이픈을 자동 삽입한다.
export function formatPhoneNumber(value: string): string {
    const numbers = value.replace(/[^0-9]/g, "").slice(0, 11);

    if (numbers.startsWith("02")) {
        if (numbers.length < 3) return numbers;
        if (numbers.length < 6) return `${numbers.slice(0, 2)}-${numbers.slice(2)}`;
        if (numbers.length < 10) {
            return `${numbers.slice(0, 2)}-${numbers.slice(2, numbers.length - 4)}-${numbers.slice(numbers.length - 4)}`;
        }
        return `${numbers.slice(0, 2)}-${numbers.slice(2, 6)}-${numbers.slice(6, 10)}`;
    }

    if (numbers.length < 4) return numbers;
    if (numbers.length < 8) return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
    if (numbers.length < 11) {
        return `${numbers.slice(0, 3)}-${numbers.slice(3, numbers.length - 4)}-${numbers.slice(numbers.length - 4)}`;
    }
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
}
