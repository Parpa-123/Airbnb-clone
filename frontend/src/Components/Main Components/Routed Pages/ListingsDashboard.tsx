import React, { useCallback, useEffect, useState } from "react";
import axiosInstance from "../../../services/connect";
import type { Listing, PaginatedResponse } from "../../../types";
import { showSuccess, showError, MESSAGES } from "../../../utils/toastMessages";
import { NavLink, useNavigate } from "react-router-dom";
import DashboardSkeleton from "../../Skeletons/DashboardSkeleton";
import { extractResults } from "../../../utils/pagination";

const ListingsDashboard: React.FC = () => {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  const fetchListings = useCallback(async () => {
    try {
      const res = await axiosInstance.get<Listing[] | PaginatedResponse<Listing>>("/listings/private/");
      setListings(extractResults(res.data));
    } catch (error: unknown) {
      showError(MESSAGES.LISTING.FETCH_FAILED);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();

    window.addEventListener("listing:created", fetchListings);
    return () => window.removeEventListener("listing:created", fetchListings);
  }, [fetchListings]);

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this listing? This action cannot be undone."
    );
    if (!confirmed) return;

    try {
      await axiosInstance.delete(`/listings/${id}/delete/`);
      setListings((prev) => prev.filter((l) => l.id !== id));
      showSuccess(MESSAGES.LISTING.DELETE_SUCCESS);
    } catch (error) {
      showError("Failed to remove listing");
    }
  };

  if (loading) return <DashboardSkeleton />;

  if (listings.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-gray-500">
        You haven’t listed any places yet
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">
          Your Listings
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {listings.length} active listing
          {listings.length > 1 ? "s" : ""}
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {listings.map((listing) => {
          const coverImage = listing.images?.[0]?.image;

          return (
            <div key={listing.id} className="group">
              <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt={listing.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                    No image
                  </div>
                )}

                {/* Actions */}
                <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/me/listings/${listing.id}/edit`);
                    }}
                    className="cursor-pointer bg-white/90 hover:bg-white text-gray-800 text-xs px-3 py-1 rounded-md shadow"
                  >
                    Edit
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/me/host/bookings?listing=${listing.id}`);
                    }}
                    className="cursor-pointer bg-brand hover:bg-brand-hover text-white text-xs px-3 py-1 rounded-md shadow"
                  >
                    Bookings
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(listing.id);
                    }}
                    className="cursor-pointer bg-red-500/90 hover:bg-red-600 text-white text-xs px-3 py-1 rounded-md shadow"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <NavLink to={`/${listing.title_slug}`}>
                <div className="mt-3 space-y-1">
                  <h3 className="text-sm font-medium text-gray-900 truncate">
                    {listing.city}, {listing.country}
                  </h3>

                  <p className="text-sm text-gray-500 truncate">
                    {listing.property_type_display}
                  </p>

                  <p className="text-sm text-gray-500">
                    {listing.beds} bed · {listing.bathrooms} bath
                  </p>

                  <p className="text-sm text-gray-900">
                    <span className="font-semibold">
                      ${listing.price_per_night}
                    </span>{" "}
                    <span className="text-gray-500">night</span>
                  </p>
                </div>
              </NavLink>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ListingsDashboard;
