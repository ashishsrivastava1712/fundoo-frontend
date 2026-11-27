import { NOTE_COLORS } from "../utils/noteColors";

/*
 * Component Name : ColorPicker
 * Description    : Lets the user pick a note colour.
 * Author         : Ashish Srivastava
 * Date           : 27/11/2026
 */

function ColorPicker({ value = "", onChange }) {

    return (
        <div className="color-picker" role="radiogroup" aria-label="Note colour">
            {NOTE_COLORS.map((color) => (
                <button
                    key={color.name}
                    type="button"
                    role="radio"
                    aria-checked={(value || "") === color.value}
                    aria-label={color.name}
                    title={color.name}
                    className={`color-swatch ${(value || "") === color.value ? "active" : ""}`}
                    style={{ background: color.value || "#ffffff" }}
                    onClick={() => onChange(color.value)}
                />
            ))}
        </div>
    );
}

export default ColorPicker;
