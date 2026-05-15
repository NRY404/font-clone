import cv2
import numpy as np
from PIL import Image
import os

def preprocess_image(image_path: str, output_path: str) -> bool:
    try:
        img = cv2.imread(image_path)
        if img is None:
            return False
        
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        _, binary = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if contours:
            x, y, w, h = cv2.boundingRect(max(contours, key=cv2.contourArea))
            cropped = binary[y:y+h, x:x+w]
        else:
            cropped = binary
        
        cropped = cv2.bitwise_not(cropped)
        
        final_img = cv2.resize(cropped, (128, 128), interpolation=cv2.INTER_AREA)
        
        cv2.imwrite(output_path, final_img)
        return True
    except Exception as e:
        print(f"Image processing error: {e}")
        return False

def extract_characters_from_page(image_path: str) -> list:
    results = []
    try:
        img = cv2.imread(image_path)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (3, 3), 0)
        _, binary = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        for i, contour in enumerate(contours):
            x, y, w, h = cv2.boundingRect(contour)
            if w > 10 and h > 10:
                char_img = binary[y:y+h, x:x+w]
                char_img = cv2.bitwise_not(char_img)
                results.append({
                    'image': char_img,
                    'x': x,
                    'y': y,
                    'width': w,
                    'height': h
                })
        
        results.sort(key=lambda c: (c['y'], c['x']))
        return results
    except Exception as e:
        print(f"Character extraction error: {e}")
        return results