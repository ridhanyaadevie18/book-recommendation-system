import requests
import webbrowser
import time

def check_servers():
    print("Checking BookWise Application Status...")
    
    # Check backend
    try:
        response = requests.get('http://localhost:5001/api/books', timeout=5)
        if response.status_code == 200:
            print("[OK] Backend Server (Port 5001): RUNNING")
            backend_ok = True
        else:
            print("[ERROR] Backend Server: ERROR")
            backend_ok = False
    except:
        print("[ERROR] Backend Server: NOT RUNNING")
        backend_ok = False
    
    # Check frontend
    try:
        response = requests.get('http://localhost:3000', timeout=5)
        if response.status_code == 200:
            print("[OK] Frontend Server (Port 3000): RUNNING")
            frontend_ok = True
        else:
            print("[ERROR] Frontend Server: ERROR")
            frontend_ok = False
    except:
        print("[ERROR] Frontend Server: NOT RUNNING")
        frontend_ok = False
    
    if backend_ok and frontend_ok:
        print("\n*** BookWise is READY TO USE! ***")
        print("Features Available:")
        print("   - User Registration & Login")
        print("   - 500+ Books Catalog")
        print("   - Smart Recommendations")
        print("   - Reading Lists & Progress Tracking")
        print("   - Book Rating System")
        print("\nAccess your application at: http://localhost:3000")
        
        # Open browser
        print("\nOpening application in browser...")
        webbrowser.open('http://localhost:3000')
        return True
    else:
        print("\nSome servers are not running properly")
        return False

if __name__ == "__main__":
    check_servers()