cmake_minimum_required(VERSION 3.24)
project(DesktopLockerBackend VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(DESKTOP_LOCKER_BUILD_TESTS "Build backend tests" OFF)

add_library(desktop_locker_backend STATIC
    src/backend.cpp
    src/crypto/key_protection.cpp
)

find_path(DESKTOP_LOCKER_SODIUM_INCLUDE_DIR sodium.h REQUIRED)
find_library(DESKTOP_LOCKER_SODIUM_LIBRARY NAMES sodium libsodium REQUIRED)

target_include_directories(desktop_locker_backend
    PUBLIC include
    PRIVATE ${DESKTOP_LOCKER_SODIUM_INCLUDE_DIR}
)

target_link_libraries(desktop_locker_backend PRIVATE ${DESKTOP_LOCKER_SODIUM_LIBRARY})

if(MSVC)
    target_compile_options(desktop_locker_backend PRIVATE /W4 /permissive-)
else()
    target_compile_options(desktop_locker_backend PRIVATE -Wall -Wextra -Wpedantic)
endif()

if(DESKTOP_LOCKER_BUILD_TESTS)
    enable_testing()
    # Test targets will be added with the first implemented backend milestone.
endif()
